import { useEffect, useState } from 'react';
import { Drawing } from '../components/Drawing';
import { Icon, TopBar, copyText, useToast } from '../components/ui';
import { store, useStore } from '../lib/store';
import { computeSplit, formatCents } from '../lib/split';
import { groupMessage } from '../lib/messages';
import { friendUrl, pagesSig, syncTab } from '../lib/cloud';
import type { Tab } from '../lib/types';

export function Send({ tab }: { tab: Tab }) {
  const { settings } = useStore();
  const [toast, say] = useToast();
  const r = computeSplit(tab);
  const payers = tab.people.filter((p) => !p.isMe && (r.shares.find((s) => s.personId === p.id)?.cents ?? 0) > 0);

  // Save the friends' pages online first, so the message carries short links.
  const sig = settings ? pagesSig(tab, settings) : '';
  const synced = !!tab.cloud && tab.cloud.sig === sig && payers.every((p) => tab.cloud!.links[p.id]);
  const [online, setOnline] = useState<'saving' | 'ready' | 'offline'>(synced ? 'ready' : 'saving');
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!sig) return;
    let live = true;
    syncTab(tab.id).then((ok) => live && setOnline(ok ? 'ready' : 'offline'));
    return () => {
      live = false;
    };
  }, [tab.id, sig, attempt]);
  const saving = online === 'saving' && !synced;

  if (!settings) {
    return (
      <div className="screen">
        <TopBar back={`#/tab/${tab.id}/people`} title="Send to the group" step="Step 3 of 3" />
        <div className="plain">
          <p style={{ fontSize: 16 }}>Add your name and PayNow number first, so friends know who to pay.</p>
          <a className="btn" href="#/setup">Set up PayNow</a>
        </div>
      </div>
    );
  }

  const message = groupMessage(tab, settings);
  const markSent = () => store.updateTab(tab.id, (x) => ({ ...x, sentAt: x.sentAt ?? Date.now() }));

  const share = async () => {
    markSent();
    if (navigator.share) {
      try {
        await navigator.share({ text: message });
        return;
      } catch {
        /* cancelled: fall back to copy */
      }
    }
    if (await copyText(message)) say('Message copied. Paste it in the group chat.');
  };

  return (
    <div className="screen brown">
      <TopBar back={`#/tab/${tab.id}/people`} title="Send to the group" step="Step 3 of 3" />
      <div className="hero" style={{ paddingTop: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
          <span className="amount" style={{ fontSize: 36 }}>{formatCents(r.totals.total)}</span>
          <span className="muted" style={{ fontSize: 15 }}>split {tab.people.length} ways, {payers.length} to collect</span>
        </div>
        <Drawing name={tab.drawing} size={96} onBrown />
      </div>
      <p className="muted" style={{ margin: '-8px 24px 20px', fontSize: 14, lineHeight: 1.4 }}>No two friends pay the exact same amount (some are a cent or so less), so each payment can be matched to one person.</p>

      <div className="sheet">
        <span className="small muted">What your friends get</span>
        <div className="bubble" style={{ marginTop: 10 }}>
          <div>{tab.name}: {formatCents(r.totals.total)} for {tab.people.length}{tab.service || tab.gst ? ', with service and GST' : ''}.</div>
          <div style={{ margin: '6px 0' }}>
            {payers.map((p) => (
              <div key={p.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span>{p.name}</span>
                <span>{formatCents(r.shares.find((s) => s.personId === p.id)!.cents)}</span>
              </div>
            ))}
          </div>
          <div style={{ background: '#fff', borderRadius: 14, padding: 10, display: 'flex', alignItems: 'center', gap: 10, marginTop: 6 }}>
            <div className="tile" style={{ width: 44, height: 44, borderRadius: 12, background: '#F6EEE7' }}><Drawing name={tab.drawing} size={30} /></div>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: 15, fontWeight: 700 }}>Pay {settings.name} by PayNow</span>
              <span className="small muted">A link for each person, with their QR</span>
            </div>
          </div>
        </div>

        <div style={{ marginTop: 20, display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button className="btn" onClick={share} disabled={saving}><Icon name="share" size={20} />{saving ? 'Making short links…' : 'Share to group chat'}</button>
          <button className="btn ghost" disabled={saving} onClick={async () => { markSent(); if (await copyText(message)) say('Message copied'); }}>Copy message</button>
        </div>
        {online === 'offline' && !synced && (
          <div className="note" style={{ marginTop: 12 }}>
            Couldn't reach Kosong just now, so these are long links. They still work, but friends won't see the dish list and you won't see who tapped "I've paid".{' '}
            <button className="textlink" onClick={() => { setOnline('saving'); setAttempt((a) => a + 1); }}>Try again</button>
          </div>
        )}

        <h2 style={{ marginTop: 28, fontSize: 17 }}>Each person's link</h2>
        <p className="small muted" style={{ margin: '4px 0 0' }}>Open one to see what your friend sees.</p>
        {payers.map((p) => {
          const cents = r.shares.find((s) => s.personId === p.id)!.cents;
          const url = friendUrl(tab, p.id, settings)!;
          return (
            <div key={p.id} className="list-row">
              <div className="main">
                <span className="name">{p.name}</span>
                <span className="small muted">{formatCents(cents)}</span>
              </div>
              <button className="iconbtn" aria-label={`Copy ${p.name}'s link`} onClick={async () => { markSent(); if (await copyText(url)) say(`${p.name}'s link copied`); }}><Icon name="copy" size={20} /></button>
              <a className="iconbtn" aria-label={`Open ${p.name}'s link`} href={url} target="_blank" rel="noreferrer"><Icon name="open" size={20} /></a>
            </div>
          );
        })}

        <a className="btn ghost" style={{ marginTop: 24 }} href={`#/tab/${tab.id}`}>Done, see who has paid</a>
      </div>
      {toast}
    </div>
  );
}
