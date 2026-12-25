// @vitest-environment node
import { describe, expect, test } from 'vitest';
import { handleApi, type LinkData } from './api';
import { sqliteDb } from './sqlite-db';

const KEY = 'k'.repeat(40);
const TAB = 'tab_0123456789abcdef';

const data = (friend: string, cents: number): LinkData => ({
  v: 1, tab: 'supper', place: '', date: '2026-12-14', org: 'Alex', paynow: '+6581234567', friend, cents,
  dishes: [['Dishes', 3000], ['Drinks', cents - 3000]],
});

function api(env = { DB: sqliteDb() }) {
  const call = async (method: string, path: string, body?: unknown, key: string | null = KEY) => {
    const headers: Record<string, string> = { 'content-type': 'application/json' };
    if (key) headers.authorization = `Bearer ${key}`;
    const res = await handleApi(
      new Request(`https://kosong.test/api/${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) }),
      env,
      1_800_000_000_000,
    );
    return { status: res.status, body: (await res.json()) as any };
  };
  return call;
}

describe('backend', () => {
  test('organiser saves a tab, friend opens a short link with the dish list, taps paid, organiser sees it', async () => {
    const call = api();
    const put = await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 5031), ben: data('ben', 5030) } });
    expect(put.status).toBe(200);
    const meiId = put.body.links.mei.id;
    expect(meiId).toMatch(/^[A-Za-z0-9]{8}$/);
    expect(put.body.links.mei.paidAt).toBeNull();

    const page = await call('GET', `p/${meiId}`, undefined, null);
    expect(page.status).toBe(200);
    expect(page.body.data.friend).toBe('mei');
    expect(page.body.data.dishes).toEqual([['Dishes', 3000], ['Drinks', 2031]]);

    const paid = await call('POST', `p/${meiId}/paid`, undefined, null);
    expect(paid.body.paidAt).toBe(1_800_000_000_000);

    const status = await call('GET', `tabs/${TAB}`);
    expect(status.body.links.mei.paidAt).toBe(1_800_000_000_000);
    expect(status.body.links.ben.paidAt).toBeNull();
  });

  test('editing the tab keeps the same links, updates amounts, and drops removed people', async () => {
    const call = api();
    const first = (await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 5031), ben: data('ben', 5030) } })).body.links;
    const second = (await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 12000) } })).body.links;
    expect(second.mei.id).toBe(first.mei.id);
    expect(second.ben).toBeUndefined();
    expect((await call('GET', `p/${first.mei.id}`, undefined, null)).body.data.cents).toBe(12000);
    expect((await call('GET', `p/${first.ben.id}`, undefined, null)).status).toBe(404);
  });

  test('someone without the key cannot read, change or delete a tab', async () => {
    const call = api();
    await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 5031) } });
    const other = 'x'.repeat(40);
    expect((await call('GET', `tabs/${TAB}`, undefined, other)).status).toBe(403);
    expect((await call('PUT', `tabs/${TAB}`, { links: {} }, other)).status).toBe(403);
    expect((await call('DELETE', `tabs/${TAB}`, undefined, other)).status).toBe(403);
    expect((await call('GET', `tabs/${TAB}`, undefined, null)).status).toBe(403);
    expect((await call('GET', `tabs/${TAB}`)).status).toBe(200);
  });

  test('deleting a tab removes its links', async () => {
    const call = api();
    const links = (await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 5031) } })).body.links;
    expect((await call('DELETE', `tabs/${TAB}`)).status).toBe(200);
    expect((await call('GET', `p/${links.mei.id}`, undefined, null)).status).toBe(404);
  });

  test('rejects bad input', async () => {
    const call = api();
    expect((await call('PUT', `tabs/short`, { links: {} })).status).toBe(400);
    expect((await call('PUT', `tabs/${TAB}`, { links: { mei: { ...data('mei', 100), cents: -5 } } })).status).toBe(400);
    expect((await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 5031) } }, 'shortkey')).status).toBe(403);
    expect((await call('GET', 'p/nope!!', undefined, null)).status).toBe(404);
    expect((await call('GET', 'p/abcdefgh', undefined, null)).status).toBe(404);
  });
});

describe('clean-up and limits', () => {
  test('tabs not changed for 90 days are deleted with their links; newer ones stay', async () => {
    const { cleanup } = await import('./api');
    const env = { DB: sqliteDb() };
    const call = api(env);
    const old = (await call('PUT', `tabs/${TAB}`, { links: { mei: data('mei', 5031) } })).body.links; // saved at 1_800_000_000_000
    const day = 24 * 60 * 60 * 1000;
    expect(await cleanup(env, 1_800_000_000_000 + 89 * day)).toBe(0);
    expect(await cleanup(env, 1_800_000_000_000 + 91 * day)).toBe(1);
    expect((await call('GET', `p/${old.mei.id}`, undefined, null)).status).toBe(404);
  });

  test('too many requests from one address get a "try again" answer', async () => {
    let n = 0;
    const env = { DB: sqliteDb(), LIMITER: { limit: async () => ({ success: ++n <= 2 }) } };
    const call = api(env);
    expect((await call('GET', 'p/abcdefgh', undefined, null)).status).toBe(404);
    expect((await call('GET', 'p/abcdefgh', undefined, null)).status).toBe(404);
    expect((await call('GET', 'p/abcdefgh', undefined, null)).status).toBe(429);
  });
});
