// Talks to Kosong's backend (worker/api.ts): saves each friend's page so links can be short
// (/p/x7k2abcd), and reads back who has tapped "I've paid".
// If the backend can't be reached, the app falls back to the long links that carry everything.
import type { Settings, Tab } from './types';
import { computeSplit } from './split';
import { linkDataFor, linkUrl, type FriendLinkData } from './link';
import { store } from './store';

export interface CloudLink {
  id: string;
  paidAt: number | null;
}
export interface CloudInfo {
  id: string; // the tab's id on the server
  key: string; // proves this browser made the tab; never shown to friends
  links: Record<string, CloudLink>; // personId -> short link
  sig?: string; // fingerprint of what was last saved, to skip saving the same thing twice
}

const randomString = (bytes: number) =>
  Array.from(crypto.getRandomValues(new Uint8Array(bytes)), (b) => b.toString(16).padStart(2, '0')).join('');

// Small, fast string fingerprint (not for security).
function fingerprint(s: string): string {
  let h1 = 0xdeadbeef ^ s.length;
  let h2 = 0x41c6ce57 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 2654435761);
    h2 = Math.imul(h2 ^ c, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (h2 >>> 0).toString(36) + (h1 >>> 0).toString(36);
}

// What each friend who owes something will see.
export function pagesFor(tab: Tab, settings: Settings): Record<string, FriendLinkData> {
  const r = computeSplit(tab);
  const out: Record<string, FriendLinkData> = {};
  for (const p of tab.people) {
    if (p.isMe) continue;
    if ((r.shares.find((s) => s.personId === p.id)?.cents ?? 0) <= 0) continue;
    const d = linkDataFor(tab, p.id, settings.name, settings.paynow);
    if (d) out[p.id] = d;
  }
  return out;
}

export const pagesSig = (tab: Tab, settings: Settings) => fingerprint(JSON.stringify(pagesFor(tab, settings)));

// The link to give a friend: short if the tab is saved online, otherwise the long one.
export function friendUrl(tab: Tab, personId: string, settings: Settings): string | null {
  const short = tab.cloud?.links[personId];
  if (short) return `${window.location.origin}/p/${short.id}`;
  const d = linkDataFor(tab, personId, settings.name, settings.paynow);
  return d ? linkUrl(d) : null;
}

const auth = (c: CloudInfo) => ({ authorization: `Bearer ${c.key}` });

// Saves the friends' pages online. Returns true if every friend now has a short link.
export async function syncTab(tabId: string): Promise<boolean> {
  const { tabs, settings } = store.get();
  let tab = tabs.find((t) => t.id === tabId);
  if (!tab || !settings) return false;
  const pages = pagesFor(tab, settings);
  if (Object.keys(pages).length === 0) return false;
  const sig = fingerprint(JSON.stringify(pages));
  const allLinked = Object.keys(pages).every((p) => tab!.cloud?.links[p]);
  if (tab.cloud?.sig === sig && allLinked) return true;

  if (!tab.cloud) {
    const cloud: CloudInfo = { id: randomString(12), key: randomString(24), links: {} };
    store.updateTab(tabId, (t) => ({ ...t, cloud: t.cloud ?? cloud }));
    tab = store.get().tabs.find((t) => t.id === tabId)!;
  }
  const cloud = tab.cloud!;
  try {
    const res = await fetch(`/api/tabs/${cloud.id}`, {
      method: 'PUT',
      headers: { 'content-type': 'application/json', ...auth(cloud) },
      body: JSON.stringify({ links: pages }),
    });
    if (!res.ok) return false;
    const { links } = (await res.json()) as { links: Record<string, CloudLink> };
    store.updateTab(tabId, (t) => (t.cloud ? { ...t, cloud: { ...t.cloud, links, sig } } : t));
    return Object.keys(pages).every((p) => links[p]);
  } catch {
    return false;
  }
}

// Reads who has tapped "I've paid". Quietly does nothing if offline.
export async function refreshPaid(tabId: string): Promise<void> {
  const tab = store.get().tabs.find((t) => t.id === tabId);
  if (!tab?.cloud) return;
  try {
    const res = await fetch(`/api/tabs/${tab.cloud.id}`, { headers: auth(tab.cloud) });
    if (!res.ok) return;
    const { links } = (await res.json()) as { links: Record<string, CloudLink> };
    const before = JSON.stringify(tab.cloud.links);
    if (JSON.stringify(links) !== before) store.updateTab(tabId, (t) => (t.cloud ? { ...t, cloud: { ...t.cloud, links } } : t));
  } catch {
    /* offline */
  }
}

export function deleteOnline(tab: Tab): void {
  if (!tab.cloud) return;
  fetch(`/api/tabs/${tab.cloud.id}`, { method: 'DELETE', headers: auth(tab.cloud) }).catch(() => {});
}

// Friend side.
export async function loadFriendPage(id: string): Promise<{ data: FriendLinkData; paidAt: number | null } | 'missing' | 'offline'> {
  try {
    const res = await fetch(`/api/p/${encodeURIComponent(id)}`);
    if (res.status === 404) return 'missing';
    if (!res.ok) return 'offline';
    return (await res.json()) as { data: FriendLinkData; paidAt: number | null };
  } catch {
    return 'offline';
  }
}

export async function tellPaid(id: string): Promise<boolean> {
  try {
    const res = await fetch(`/api/p/${encodeURIComponent(id)}/paid`, { method: 'POST' });
    return res.ok;
  } catch {
    return false;
  }
}

// When a friend tapped "I've paid" but you haven't marked them paid yet.
export const saysPaid = (tab: Tab, personId: string): number | null =>
  (tab.status[personId] ?? 'waiting') === 'waiting' ? tab.cloud?.links[personId]?.paidAt ?? null : null;
