import { useEffect, useState } from 'react';
import { Drawing } from '../components/Drawing';
import { Avatar, Icon, Progress, TopBar, copyText, useToast } from '../components/ui';
import { store, useStore } from '../lib/store';
import { computeSplit, formatCents } from '../lib/split';
import { progressFor, formatDate } from '../lib/status';
import { reminderMessage } from '../lib/messages';
import { deleteOnline, friendUrl, refreshPaid, saysPaid, syncTab } from '../lib/cloud';
import type { PayStatus, Tab } from '../lib/types';

const LABEL: Record<PayStatus, string> = { waiting: 'Waiting', ticked: 'Ticked by you', bank: 'Bank alert' };

export function TabDetail({ tab }: { tab: Tab }) {
  const { settings } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const [toast, say] = useToast();
  const r = computeSplit(tab);
  const pr = progressFor(tab);
  const setStatus = (id: string, s: PayStatus) => store.updateTab(tab.id, (x) => ({ ...x, status: { ...x.status, [id]: s } }));

  // Keep friends' pages up to date if the tab was edited after sending, and check who
  // has tapped "I've paid" every 15 seconds while this screen is open.
  const online = !!tab.cloud;
  useEffect(() => {
    if (!online) return;
    syncTab(tab.id).then(() => refreshPaid(tab.id));
    const timer = window.setInterval(() => document.visibilityState === 'visible' && refreshPaid(tab.id), 15000);
    return () => window.clearInterval(timer);
  }, [tab.id, online]);

  const remind = async (id: string) => {
    if (!settings) return say('Set up your PayNow number first');
    const msg = reminderMessage(tab, id, settings);
    if (navigator.share) {
      try { await navigator.share({ text: msg }); return; } catch { /* fall back */ }
    }
    if (await copyText(msg)) say('Reminder copied. Paste it to them.');
  };

  const order = [...tab.people].sort((a, b) => {
    const rank = (id: string, isMe?: boolean) => (isMe ? 3 : saysPaid(tab, id) ? -1 : (tab.status[id] ?? 'waiting') === 'waiting' ? 0 : 1);
    return rank(a.id, a.isMe) - rank(b.id, b.isMe);
  });

  return (
    <div className="screen brown">
      <TopBar back="#/" />
      <div className="hero" style={{ position: 'relative', paddingTop: 0, minHeight: 196 }}>
        <Drawing name={tab.drawing} size={118} onBrown style={{ position: 'absolute', right: 12, top: -14 }} />
        <h1 style={{ fontSize: 28, fontWeight: 800, letterSpacing: '-.02em', paddingRight: 120 }}>{tab.name}</h1>
        <span className="muted" style={{ display: 'block', marginTop: 4, fontSize: 15 }}>
          {[formatDate(tab.date), tab.place, `${tab.people.length} people`].filter(Boolean).join(', ')}
        </span>
        <span className="muted" style={{ display: 'block', marginTop: 26, fontSize: 15 }}>Paid back</span>
        <span className="amount" style={{ display: 'block', marginTop: 2, fontSize: 30 }}>
          {formatCents(pr.paidBack)} <span className="muted" style={{ fontSize: 17, fontWeight: 600, letterSpacing: 0 }}>of {formatCents(pr.owed)}</span>
        </span>
        <div style={{ marginTop: 12 }}><Progress done={pr.payers.length - pr.waiting.length} total={pr.payers.length} /></div>
      </div>

      <div className="sheet">
        <h2>People</h2>
        {order.map((p) => {
          const i = tab.people.findIndex((x) => x.id === p.id);
          const cents = r.shares.find((s) => s.personId === p.id)?.cents ?? 0;
          if (p.isMe) {
            return (
              <div key={p.id} className="list-row">
                <Avatar person={p} index={i} />
                <div className="main"><span className="name">You</span><span className="small muted">Your own share</span></div>
                <span className="muted" style={{ fontWeight: 700 }}>{formatCents(cents)}</span>
              </div>
            );
          }
          const status = tab.status[p.id] ?? 'waiting';
          const paid = status !== 'waiting';
          const isOpen = open === p.id;
          const claimed = saysPaid(tab, p.id);
          return (
            <div key={p.id} style={{ borderBottom: '1px solid #EEE7E1' }}>
              <button className="rowbtn" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : p.id)}>
                <div className="list-row" style={{ borderBottom: 0 }}>
                  <Avatar person={p} index={i} />
                  <div className="main">
                    <span className="name">{p.name}{claimed ? <span className="chip says">Says paid</span> : <span className={`chip ${status}`}>{LABEL[status]}</span>}</span>
                    <span className="small muted">
                      {claimed
                        ? `Tapped "I've paid" ${whenText(claimed)}. Check your bank, then mark paid.`
                        : paid ? (status === 'bank' ? 'Matched from your bank alert' : 'You marked this as paid') : tab.sentAt ? 'Link sent' : 'Link not sent yet'}
                    </span>
                  </div>
                  <span style={{ fontWeight: 700 }} className={paid ? 'green' : ''}>{paid ? '+' : ''}{formatCents(cents)}</span>
                </div>
              </button>
              {isOpen && (
                <div style={{ display: 'flex', gap: 8, padding: '0 0 12px 54px', flexWrap: 'wrap' }}>
                  {paid ? (
                    <button className="btn ghost small" onClick={() => { setStatus(p.id, 'waiting'); setOpen(null); }}>Mark as not paid</button>
                  ) : (
                    <>
                      <button className="btn small" onClick={() => { setStatus(p.id, 'ticked'); setOpen(null); }}><Icon name="check" size={18} />Mark paid</button>
                      <button className="btn ghost small" onClick={() => remind(p.id)}><Icon name="bell" size={18} />Remind</button>
                    </>
                  )}
                  {settings && (
                    <a className="btn ghost small" href={friendUrl(tab, p.id, settings) ?? '#'} target="_blank" rel="noreferrer">Their link</a>
                  )}
                </div>
              )}
            </div>
          );
        })}

        <a className="rowbtn" href={`#/tab/${tab.id}/receipt`}>
          <div className="list-row" style={{ minHeight: 46 }}>
            <span style={{ flex: 1 }}>Receipt and split</span>
            <span className="muted" style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 15 }}>{tab.dishes.length} {tab.dishes.length === 1 ? 'dish' : 'dishes'}<Icon name="chevron" size={18} /></span>
          </div>
        </a>
        <a className="rowbtn" href={`#/tab/${tab.id}/send`}>
          <div className="list-row" style={{ minHeight: 46 }}>
            <span style={{ flex: 1 }}>Send links again</span>
            <Icon name="chevron" size={18} stroke="#5F6472" />
          </div>
        </a>
        <button className="textlink" style={{ marginTop: 24, color: '#5F6472', fontSize: 14 }}
          onClick={() => { if (window.confirm(`Delete "${tab.name}"?`)) { deleteOnline(tab); store.deleteTab(tab.id); window.location.hash = '#/'; } }}>
          Delete this tab
        </button>
      </div>

      {pr.waiting.length > 0 && (
        <div className="footer" style={{ background: '#fff' }}>
          <button className="btn" onClick={() => (pr.waiting.length === 1 ? remind(pr.waiting[0].id) : setOpen(pr.waiting[0].id))}>
            <Icon name="bell" size={20} />
            {pr.waiting.length === 1 ? `Remind ${pr.waiting[0].name} now` : `Remind ${pr.waiting.length} people`}
          </button>
        </div>
      )}
      {toast}
    </div>
  );
}

// "at 5:02 pm" today, otherwise "on 14 Dec".
function whenText(ms: number): string {
  const d = new Date(ms);
  const sameDay = d.toDateString() === new Date().toDateString();
  return sameDay
    ? `at ${d.toLocaleTimeString('en-SG', { hour: 'numeric', minute: '2-digit' }).toLowerCase()}`
    : `on ${d.toLocaleDateString('en-SG', { day: 'numeric', month: 'short' })}`;
}
