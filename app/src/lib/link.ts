// Friend links carry everything the friend's page needs inside the URL (after #/p/),
// so they work with no server. They are the fallback when cloud.ts can't make a short link.
// v2 (14 Dec 2026) is a compact array without dishes, to keep links short:
//   [2, tab, org, paynow, friend, cents, place?]
// v1 links (#/pay/, full JSON object with dishes) still open.
import type { Tab } from './types';
import { computeSplit } from './split';
import { normaliseMobile } from './paynow';

export interface FriendLinkData {
  v: 1;
  tab: string; // tab name
  place: string;
  date: string; // yyyy-mm-dd
  org: string; // organiser's name
  paynow: string; // organiser's PayNow mobile
  friend: string;
  cents: number;
  dishes: [string, number][]; // [dish name, this friend's food share in cents]
}

const toB64Url = (s: string) => {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  bytes.forEach((b) => (bin += String.fromCharCode(b)));
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
};

const fromB64Url = (s: string) => {
  const bin = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
};

// SG mobiles go in as 8 digits; anything else is kept as typed.
const shortMobile = (m: string) => normaliseMobile(m)?.slice(3) ?? m;

export function encodeLink(d: FriendLinkData): string {
  const a: (string | number)[] = [2, d.tab, d.org, shortMobile(d.paynow), d.friend, d.cents];
  if (d.place) a.push(d.place);
  return toB64Url(JSON.stringify(a));
}

export function decodeLink(s: string): FriendLinkData | null {
  try {
    const d = JSON.parse(fromB64Url(s));
    if (Array.isArray(d) && d[0] === 2) {
      const [, tab, org, paynow, friend, cents, place = ''] = d;
      if ([tab, org, paynow, friend, place].every((x) => typeof x === 'string') && Number.isInteger(cents) && cents > 0)
        return { v: 1, tab, place, date: '', org, paynow, friend, cents, dishes: [] };
      return null;
    }
    if (d && d.v === 1 && typeof d.cents === 'number' && typeof d.paynow === 'string' && typeof d.friend === 'string') return d;
  } catch {
    /* fall through */
  }
  return null;
}

export function linkDataFor(tab: Tab, personId: string, orgName: string, paynow: string): FriendLinkData | null {
  const person = tab.people.find((p) => p.id === personId);
  if (!person) return null;
  const share = computeSplit(tab).shares.find((s) => s.personId === personId);
  if (!share) return null;
  const dishes: [string, number][] =
    tab.mode === 'even'
      ? [['Even share of the bill', share.foodCents]]
      : tab.dishes
          .filter((d) => d.who.includes(personId))
          .map((d) => [d.name, Math.round(d.priceCents / d.who.filter((id) => tab.people.some((p) => p.id === id)).length)]);
  return {
    v: 1,
    tab: tab.name,
    place: tab.place,
    date: tab.date,
    org: orgName,
    paynow,
    friend: person.name,
    cents: share.cents,
    dishes,
  };
}

export function linkUrl(d: FriendLinkData): string {
  const base = window.location.origin + window.location.pathname;
  return `${base}#/p/${encodeLink(d)}`;
}
