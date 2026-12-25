import { useEffect, useSyncExternalStore } from 'react';
import { newId, store, useStore } from './lib/store';
import type { Tab } from './lib/types';
import { Home } from './screens/Home';
import { Setup } from './screens/Setup';
import { Receipt } from './screens/Receipt';
import { People } from './screens/People';
import { Send } from './screens/Send';
import { TabDetail } from './screens/TabDetail';
import { FriendPay, FriendPaid, FriendShort } from './screens/FriendPay';
import { Privacy } from './screens/Privacy';

// Hash routes, so it works from any static host (and from a phone on the same Wi-Fi):
//   /p/:id (short friend link, page data from the backend)
//   #/  #/setup  #/tab/:id  #/tab/:id/receipt|people|send  #/p/:code (old: #/pay/)  #/paid/:code  #/privacy
const subscribeHash = (cb: () => void) => {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
};
const useHash = () => useSyncExternalStore(subscribeHash, () => window.location.hash || '#/');

export function startNewTab() {
  // Drop untouched drafts so they don't pile up.
  for (const t of store.get().tabs) if (!t.name.trim() && t.dishes.length === 0 && t.people.length < 2) store.deleteTab(t.id);
  const t = newTab();
  store.upsertTab(t);
  window.location.hash = `#/tab/${t.id}/receipt`;
}

function newTab(): Tab {
  return {
    id: newId(),
    name: '',
    place: '',
    date: new Date().toISOString().slice(0, 10),
    drawing: 'bowl',
    mode: 'dish',
    service: true,
    gst: true,
    totalOverrideCents: null,
    people: [{ id: 'me', name: 'You', isMe: true }],
    dishes: [],
    status: {},
    createdAt: Date.now(),
    sentAt: null,
  };
}

export function App() {
  const hash = useHash();
  const { tabs, settings } = useStore();
  const parts = hash.replace(/^#\/?/, '').split('/');

  useEffect(() => window.scrollTo(0, 0), [hash]);

  // Friend pages first: they never need the organiser's data.
  const short = window.location.pathname.match(/^\/p\/([A-Za-z0-9]{6,16})\/?$/);
  if (short) return <FriendShort id={short[1]} />;
  if ((parts[0] === 'p' || parts[0] === 'pay') && parts[1]) return <FriendPay code={parts[1]} />;
  if (parts[0] === 'paid' && parts[1]) return <FriendPaid code={parts[1]} />;
  if (parts[0] === 'privacy') return <Privacy />;

  if (parts[0] === 'setup' || !settings) return <Setup />;

  if (parts[0] === 'tab') {
    const tab = tabs.find((t) => t.id === parts[1]);
    if (!tab) return <Home />;
    if (parts[2] === 'receipt') return <Receipt key={tab.id} tab={tab} />;
    if (parts[2] === 'people') return <People key={tab.id} tab={tab} />;
    if (parts[2] === 'send') return <Send key={tab.id} tab={tab} />;
    return <TabDetail key={tab.id} tab={tab} />;
  }

  return <Home />;
}
