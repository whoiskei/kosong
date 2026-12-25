// Kosong's small backend: short friend links and the "I've paid" signal.
// Runs on Cloudflare Workers with a D1 (SQLite) database bound as DB.
//
//   PUT    /api/tabs/:tabId   organiser saves the friends' pages (Authorization: Bearer <key>)
//   GET    /api/tabs/:tabId   organiser reads each friend's link id and "I've paid" time
//   DELETE /api/tabs/:tabId   organiser deletes the tab and its links
//   GET    /api/p/:id         a friend's page data
//   POST   /api/p/:id/paid    the friend tapped "I've paid"
//
// No accounts yet: whoever created a tab holds its key (kept in their browser).

// The parts of Cloudflare's D1 API used here, so tests can pass in a plain SQLite stand-in.
export interface Stmt {
  bind(...values: unknown[]): Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface DB {
  prepare(sql: string): Stmt;
  batch(statements: Stmt[]): Promise<unknown[]>;
}
// Cloudflare's rate limiter (wrangler.jsonc "ratelimits"). Optional, so the app still works without it.
export interface RateLimiter {
  limit(o: { key: string }): Promise<{ success: boolean }>;
}
export interface Env {
  DB: DB;
  LIMITER?: RateLimiter;
}

// Tabs nobody has changed for this long are deleted, with their links (see cleanup()).
export const KEEP_DAYS = 90;

// What a friend's page shows. Same shape as the app's FriendLinkData.
export interface LinkData {
  v: 1;
  tab: string;
  place: string;
  date: string;
  org: string;
  paynow: string;
  friend: string;
  cents: number;
  dishes: [string, number][];
}

export interface LinkState {
  id: string;
  paidAt: number | null;
}

const MAX_BODY = 64 * 1024;
const MAX_PEOPLE = 60;
const MAX_DISHES = 150;

// No 0/O, 1/l/I: easy to read out loud. 8 characters from 55 is about 46 bits.
const ALPHABET = '23456789abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
export function randomId(length = 8): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join('');
}

async function sha256(s: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s));
  return Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
}

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
const fail = (status: number, error: string) => json({ error }, status);

const str = (x: unknown, max: number) => typeof x === 'string' && x.length <= max;

export function validLinkData(d: unknown): d is LinkData {
  if (!d || typeof d !== 'object') return false;
  const x = d as Record<string, unknown>;
  return (
    x.v === 1 &&
    str(x.tab, 120) &&
    str(x.place, 120) &&
    str(x.date, 20) &&
    str(x.org, 80) &&
    str(x.paynow, 30) &&
    str(x.friend, 80) &&
    Number.isInteger(x.cents) &&
    (x.cents as number) > 0 &&
    (x.cents as number) <= 10_000_000 &&
    Array.isArray(x.dishes) &&
    x.dishes.length <= MAX_DISHES &&
    x.dishes.every((e) => Array.isArray(e) && e.length === 2 && str(e[0], 120) && Number.isInteger(e[1]))
  );
}

async function readJson(req: Request): Promise<unknown> {
  const text = await req.text();
  if (text.length > MAX_BODY) throw new Error('too big');
  return JSON.parse(text);
}

const bearer = (req: Request) => (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
const validTabId = (id: string) => /^[A-Za-z0-9_-]{16,64}$/.test(id);
const validLinkId = (id: string) => /^[A-Za-z0-9]{6,16}$/.test(id);

async function linkStates(db: DB, tabId: string): Promise<Record<string, LinkState>> {
  const { results } = await db
    .prepare('SELECT id, person, paid_at FROM links WHERE tab_id = ?')
    .bind(tabId)
    .all<{ id: string; person: string; paid_at: number | null }>();
  return Object.fromEntries(results.map((r) => [r.person, { id: r.id, paidAt: r.paid_at ?? null }]));
}

// Checks the organiser's key. Returns 'new' if the tab doesn't exist yet.
async function checkKey(db: DB, tabId: string, key: string): Promise<'ok' | 'new' | 'denied'> {
  if (key.length < 32) return 'denied';
  const row = await db.prepare('SELECT key_hash FROM tabs WHERE id = ?').bind(tabId).first<{ key_hash: string }>();
  if (!row) return 'new';
  return row.key_hash === (await sha256(key)) ? 'ok' : 'denied';
}

export async function handleApi(req: Request, env: Env, now = Date.now()): Promise<Response> {
  const url = new URL(req.url);
  const parts = url.pathname.replace(/^\/api\/?/, '').split('/').filter(Boolean);
  const db = env.DB;

  try {
    // Spam limit: requests per minute from one address (set in wrangler.jsonc).
    if (env.LIMITER) {
      const ip = req.headers.get('cf-connecting-ip') ?? 'unknown';
      const { success } = await env.LIMITER.limit({ key: ip });
      if (!success) return fail(429, 'too many requests, try again in a minute');
    }

    // Friend side: no key, just the unguessable link id.
    if (parts[0] === 'p' && parts[1] && validLinkId(parts[1])) {
      const id = parts[1];
      if (req.method === 'GET' && parts.length === 2) {
        const row = await db.prepare('SELECT data, paid_at FROM links WHERE id = ?').bind(id).first<{ data: string; paid_at: number | null }>();
        if (!row) return fail(404, 'not found');
        return json({ data: JSON.parse(row.data), paidAt: row.paid_at ?? null });
      }
      if (req.method === 'POST' && parts[2] === 'paid' && parts.length === 3) {
        const row = await db.prepare('SELECT paid_at FROM links WHERE id = ?').bind(id).first<{ paid_at: number | null }>();
        if (!row) return fail(404, 'not found');
        if (row.paid_at == null) await db.prepare('UPDATE links SET paid_at = ? WHERE id = ?').bind(now, id).run();
        return json({ paidAt: row.paid_at ?? now });
      }
      return fail(405, 'method not allowed');
    }

    // Organiser side.
    if (parts[0] === 'tabs' && parts[1] && parts.length === 2) {
      const tabId = parts[1];
      if (!validTabId(tabId)) return fail(400, 'bad tab id');
      const key = bearer(req);
      const access = await checkKey(db, tabId, key);
      if (access === 'denied') return fail(403, 'wrong key');

      if (req.method === 'GET') {
        if (access === 'new') return fail(404, 'not found');
        return json({ links: await linkStates(db, tabId) });
      }

      if (req.method === 'DELETE') {
        if (access === 'new') return json({ ok: true });
        await db.batch([
          db.prepare('DELETE FROM links WHERE tab_id = ?').bind(tabId),
          db.prepare('DELETE FROM tabs WHERE id = ?').bind(tabId),
        ]);
        return json({ ok: true });
      }

      if (req.method === 'PUT') {
        let body: unknown;
        try {
          body = await readJson(req);
        } catch {
          return fail(400, 'bad body');
        }
        const links = (body as { links?: unknown })?.links;
        if (!links || typeof links !== 'object' || Array.isArray(links)) return fail(400, 'bad body');
        const entries = Object.entries(links as Record<string, unknown>);
        if (entries.length > MAX_PEOPLE) return fail(400, 'too many people');
        for (const [person, data] of entries) {
          if (!str(person, 40) || !validLinkData(data)) return fail(400, `bad data for ${String(person).slice(0, 40)}`);
        }

        const statements: Stmt[] = [];
        if (access === 'new') {
          statements.push(db.prepare('INSERT INTO tabs (id, key_hash, created_at, updated_at) VALUES (?, ?, ?, ?)').bind(tabId, await sha256(key), now, now));
        } else {
          statements.push(db.prepare('UPDATE tabs SET updated_at = ? WHERE id = ?').bind(now, tabId));
        }
        const existing = access === 'new' ? {} : await linkStates(db, tabId);
        const wanted = new Set(entries.map(([p]) => p));
        for (const [person, data] of entries) {
          const text = JSON.stringify(data);
          if (existing[person]) {
            statements.push(db.prepare('UPDATE links SET data = ? WHERE id = ?').bind(text, existing[person].id));
          } else {
            statements.push(
              db.prepare('INSERT INTO links (id, tab_id, person, data, paid_at, created_at) VALUES (?, ?, ?, ?, NULL, ?)').bind(randomId(), tabId, person, text, now),
            );
          }
        }
        // Someone removed from the tab: their link stops working.
        for (const [person, s] of Object.entries(existing)) {
          if (!wanted.has(person)) statements.push(db.prepare('DELETE FROM links WHERE id = ?').bind(s.id));
        }
        await db.batch(statements);
        return json({ links: await linkStates(db, tabId) });
      }
      return fail(405, 'method not allowed');
    }

    return fail(404, 'not found');
  } catch (e) {
    console.error('api error', e);
    return fail(500, 'server error');
  }
}

// Runs once a day (cron in wrangler.jsonc): deletes tabs not changed for KEEP_DAYS, and their links.
export async function cleanup(env: Env, now = Date.now()): Promise<number> {
  const cutoff = now - KEEP_DAYS * 24 * 60 * 60 * 1000;
  const { results } = await env.DB.prepare('SELECT id FROM tabs WHERE updated_at < ?').bind(cutoff).all<{ id: string }>();
  if (results.length === 0) return 0;
  const statements: Stmt[] = [];
  for (const { id } of results) {
    statements.push(env.DB.prepare('DELETE FROM links WHERE tab_id = ?').bind(id));
    statements.push(env.DB.prepare('DELETE FROM tabs WHERE id = ?').bind(id));
  }
  await env.DB.batch(statements);
  return results.length;
}

