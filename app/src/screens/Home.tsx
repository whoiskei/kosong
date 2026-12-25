import { useEffect } from 'react';
import { Drawing, DrawingTile } from '../components/Drawing';
import { Icon, Progress } from '../components/ui';
import { store, useStore } from '../lib/store';
import { progressFor, namesList } from '../lib/status';
import { formatCents } from '../lib/split';
import { startNewTab } from '../App';
import { refreshPaid, saysPaid } from '../lib/cloud';

export function Home() {
  const { tabs } = useStore();
  const withProgress = tabs.map((t) => ({ tab: t, pr: progressFor(t) }));
  const open = withProgress.filter((x) => !x.pr.settled && x.pr.payers.length > 0);
  const drafts = withProgress.filter((x) => x.pr.payers.length === 0);
  const settled = withProgress.filter((x) => x.pr.settled);
  const current = open[0];
  const openIds = open.filter((x) => x.tab.cloud).map((x) => x.tab.id).join(',');

  // Check who has tapped "I've paid" on tabs still collecting.
  useEffect(() => {
    if (openIds) openIds.split(',').forEach((id) => refreshPaid(id));
  }, [openIds]);

  return (
    <div className="screen brown">
      <div className="hero">
        <div style={{ height: 44, display: 'flex', alignItems: 'center', gap: 10 }}>
          <a href="#/setup" aria-label="Your details" className="avatar" style={{ width: 36, height: 36, background: '#F3B565', fontSize: 14, textDecoration: 'none' }}>
            Me
          </a>
          <span style={{ flex: 1, fontSize: 18, fontWeight: 800 }}>Kosong</span>
        </div>

        {current ? (
          <>
            <div style={{ position: 'relative', marginTop: 18, height: 170 }}>
              <Drawing name={current.tab.drawing} size={150} onBrown style={{ position: 'absolute', right: -12, top: -8 }} />
              <a className="pill" href={`#/tab/${current.tab.id}`} style={{ position: 'absolute', left: 0, top: 0 }}>
                {current.tab.name}
                <Icon name="chevron" size={14} width={2.6} />
              </a>
              <span className="amount" style={{ position: 'absolute', left: 0, top: 50, fontSize: 60, lineHeight: 1, letterSpacing: '-.04em' }}>
                {formatCents(current.pr.left)}
              </span>
              <span className="muted" style={{ position: 'absolute', left: 0, top: 116, width: 210, fontSize: 16, lineHeight: 1.15, display: '-webkit-box', WebkitBoxOrient: 'vertical', WebkitLineClamp: 2, overflow: 'hidden' }}>
                left to collect from {namesList(current.pr.waiting.map((w) => w.name))}
              </span>
              <div style={{ position: 'absolute', left: 0, right: 0, top: 158 }}>
                <Progress done={current.pr.payers.length - current.pr.waiting.length} total={current.pr.payers.length} />
              </div>
            </div>
            <div className="actions">
              <a className="action" href={`#/tab/${current.tab.id}`}>
                <span className="circle"><Icon name="bell" /></span>Remind
              </a>
              <a className="action" href={`#/tab/${current.tab.id}`}>
                <span className="circle"><Icon name="check" /></span>Mark paid
              </a>
              <a className="action" href={`#/tab/${current.tab.id}/send`}>
                <span className="circle"><Icon name="link" /></span>Share link
              </a>
              <a className="action" href={`#/tab/${current.tab.id}/people`}>
                <span className="circle"><Icon name="edit" /></span>Edit split
              </a>
            </div>
          </>
        ) : (
          <div style={{ padding: '24px 0 8px' }}>
            <Drawing name="bowl" size={110} onBrown />
            <h1 style={{ fontSize: 30, fontWeight: 800, marginTop: 8 }}>{tabs.length ? 'Everyone has paid' : 'No tabs yet'}</h1>
            <p className="muted" style={{ margin: '6px 0 0', fontSize: 16 }}>Paid for something? Start a tab and send each person their link.</p>
          </div>
        )}
      </div>

      <div className="sheet">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <h2>Tabs</h2>
          <button className="btn small" onClick={startNewTab}><Icon name="plus" size={18} />New tab</button>
        </div>
        {open.length > 0 && <h3 style={{ fontSize: 15, fontWeight: 600, marginTop: 16 }} className="muted">Still collecting</h3>}
        {open.map(({ tab, pr }) => (
          <a key={tab.id} className="rowbtn" href={`#/tab/${tab.id}`}>
            <div className="list-row" style={{ borderBottom: 0 }}>
              <DrawingTile name={tab.drawing} />
              <div className="main">
                <span className="name">{tab.name}</span>
                <span className="small muted">{`${namesList(pr.waiting.map((w) => w.name))} still ${pr.waiting.length === 1 ? 'owes' : 'owe'}`}</span>
                {pr.waiting.some((w) => saysPaid(tab, w.id)) && (
                  <span className="small" style={{ color: '#6B4A00' }}>
                    {`${namesList(pr.waiting.filter((w) => saysPaid(tab, w.id)).map((w) => w.name))} ${pr.waiting.filter((w) => saysPaid(tab, w.id)).length === 1 ? 'says they have' : 'say they have'} paid. Check your bank.`}
                  </span>
                )}
              </div>
              <span style={{ fontSize: 15, fontWeight: 600 }}>{formatCents(pr.left)}</span>
            </div>
          </a>
        ))}
        {drafts.length > 0 && <h3 style={{ fontSize: 15, fontWeight: 600, marginTop: 16 }} className="muted">Not finished</h3>}
        {drafts.map(({ tab }) => (
          <a key={tab.id} className="rowbtn" href={`#/tab/${tab.id}/receipt`}>
            <div className="list-row" style={{ borderBottom: 0 }}>
              <DrawingTile name={tab.drawing} />
              <div className="main">
                <span className="name">{tab.name || 'New tab'}</span>
                <span className="small muted">{tab.dishes.length} {tab.dishes.length === 1 ? 'dish' : 'dishes'}, not split yet</span>
              </div>
            </div>
          </a>
        ))}
        {settled.length > 0 && <h3 style={{ fontSize: 15, fontWeight: 600, marginTop: 16 }} className="muted">Settled</h3>}
        {settled.map(({ tab, pr }) => (
          <a key={tab.id} className="rowbtn" href={`#/tab/${tab.id}`}>
            <div className="list-row" style={{ borderBottom: 0 }}>
              <DrawingTile name={tab.drawing} />
              <div className="main">
                <span className="name">{tab.name}</span>
                <span className="small muted">All paid back</span>
              </div>
              <span className="muted" style={{ fontSize: 15, fontWeight: 600 }}>{formatCents(pr.owed)}</span>
            </div>
          </a>
        ))}
        <p className="small muted" style={{ marginTop: 28 }}>
          Test version. Tabs are kept in this browser until you send them.{' '}
          <button className="textlink small" style={{ fontSize: 13 }} onClick={() => store.resetSample()}>Reset the sample tab</button>
        </p>
      </div>
    </div>
  );
}
