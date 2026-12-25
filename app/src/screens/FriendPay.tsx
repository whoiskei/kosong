import { useEffect, useState } from 'react';
import { Drawing } from '../components/Drawing';
import { Icon, copyText, qrDataUrl, useToast } from '../components/ui';
import { buildPayload, normaliseMobile, transferNote } from '../lib/paynow';
import { formatCents } from '../lib/split';
import { decodeLink, type FriendLinkData } from '../lib/link';
import { loadFriendPage, tellPaid } from '../lib/cloud';

// Short link: /p/x7k2abcd, page data comes from the backend (includes the dish list).
export function FriendShort({ id }: { id: string }) {
  const [state, setState] = useState<FriendLinkData | 'loading' | 'missing' | 'offline'>('loading');
  const [paid, setPaid] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let live = true;
    loadFriendPage(id).then((r) => live && setState(typeof r === 'string' ? r : r.data));
    return () => {
      live = false;
    };
  }, [id, attempt]);

  if (state === 'loading') return <Loading />;
  if (state === 'missing') return <BadLink />;
  if (state === 'offline')
    return (
      <div className="screen brown">
        <div className="hero" style={{ textAlign: 'center', paddingTop: 80 }}>
          <Drawing name="bowl" size={120} onBrown />
          <h1 style={{ marginTop: 16, fontSize: 26, fontWeight: 800 }}>Can't load this right now</h1>
          <p className="muted" style={{ fontSize: 16, lineHeight: 1.4 }}>Check your connection and try again.</p>
          <button className="btn kaya" style={{ marginTop: 20 }} onClick={() => { setState('loading'); setAttempt((a) => a + 1); }}>Try again</button>
        </div>
      </div>
    );
  if (paid) return <PaidView d={state} onBack={() => setPaid(false)} />;
  return (
    <Pay
      d={state}
      onPaid={() => {
        tellPaid(id); // best effort: the organiser still checks their bank
        setPaid(true);
      }}
    />
  );
}

// Long link: everything is inside the URL (fallback, and links sent before 15 Dec 2026).
export function FriendPay({ code }: { code: string }) {
  const d = decodeLink(code);
  if (!d) return <BadLink />;
  return <Pay d={d} onPaid={() => (window.location.hash = `#/paid/${code}`)} />;
}

function Loading() {
  return (
    <div className="screen brown">
      <div className="hero" style={{ textAlign: 'center', paddingTop: 120 }}>
        <Drawing name="bowl" size={90} onBrown />
        <p className="muted" style={{ fontSize: 16 }}>Loading…</p>
      </div>
    </div>
  );
}

function Pay({ d, onPaid }: { d: FriendLinkData; onPaid: () => void }) {
  const [toast, say] = useToast();
  const [showDishes, setShowDishes] = useState(false);
  let payload = '';
  try {
    payload = buildPayload({ mobile: d.paynow, amountCents: d.cents, reference: transferNote(d.tab, d.friend) });
  } catch {
    return <BadLink />;
  }
  const qr = qrDataUrl(payload);
  const food = d.dishes.reduce((s, x) => s + x[1], 0);
  const extra = d.cents - food;
  const number = normaliseMobile(d.paynow) ?? d.paynow;

  return (
    <div className="screen brown">
      <div className="hero" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: 18 }}>
        <span style={{ alignSelf: 'flex-start', fontSize: 16, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
          <Drawing name="bowl" size={22} onBrown />Kosong
        </span>
        <Drawing name="bowl" size={84} onBrown />
        <span className="muted" style={{ fontSize: 15 }}>{d.org} paid for {d.tab}{d.place ? ` at ${d.place}` : ''}</span>
        <span style={{ marginTop: 12, fontSize: 17, fontWeight: 600 }}>{d.friend}, your share is</span>
        <span className="amount" style={{ fontSize: 54, lineHeight: 1.05 }}>{formatCents(d.cents)}</span>
      </div>

      <div className="sheet" style={{ display: 'flex', flexDirection: 'column', paddingBottom: 40 }}>
        <div style={{ alignSelf: 'center', padding: 12, borderRadius: 20, border: '1.5px solid #EEE7E1', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
          <img className="qrimg" src={qr} alt={`PayNow QR code to pay ${d.org} ${formatCents(d.cents)}`} />
          <span className="small muted">PayNow to {d.org}, {formatCents(d.cents)} fixed</span>
        </div>
        <p className="muted" style={{ margin: '10px 0 0', textAlign: 'center', fontSize: 14 }}>
          Scan from another phone, or save the QR and open it in your bank app.
        </p>
        <div className="row2" style={{ marginTop: 12 }}>
          <a className="btn ghost" href={qr} download={`paynow-${d.org}-${(d.cents / 100).toFixed(2)}.gif`}><Icon name="download" size={18} />Save QR</a>
          <button className="btn ghost" onClick={async () => { if (await copyText(number)) say(`${number} copied`); }}><Icon name="copy" size={18} />Copy number</button>
        </div>
        <button className="btn" style={{ marginTop: 10 }} onClick={onPaid}>I've paid</button>
        <p className="small muted" style={{ textAlign: 'center', margin: '8px 0 0' }}>Paying by number? Send exactly {formatCents(d.cents)} so it's matched to you.</p>

        {d.dishes.length > 0 && <>
        <button className="rowbtn" aria-expanded={showDishes} onClick={() => setShowDishes(!showDishes)}
          style={{ marginTop: 10, height: 44, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: 15 }}>
          <span>What you had</span>
          <span className="muted" style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 14 }}>
            {d.dishes.length} {d.dishes.length === 1 ? 'item' : 'items'}<Icon name={showDishes ? 'down' : 'chevron'} size={16} />
          </span>
        </button>
        {showDishes && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, fontSize: 15 }}>
            {d.dishes.map(([name, c], i) => (
              <div key={i} style={{ display: 'flex', justifyContent: 'space-between' }}><span>{name}</span><span>{formatCents(c)}</span></div>
            ))}
            {extra !== 0 && (
              <div className="muted" style={{ display: 'flex', justifyContent: 'space-between' }}><span>Service charge, GST and rounding</span><span>{formatCents(extra)}</span></div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, borderTop: '1px solid #EEE7E1', paddingTop: 6 }}><span>Your share</span><span>{formatCents(d.cents)}</span></div>
          </div>
        )}
        </>}
      </div>
      <a href="/#/privacy" className="small" style={{ color: 'rgba(255,255,255,.7)', textAlign: 'center', display: 'block', margin: '16px 0 32px' }}>How Kosong uses your data</a>
      {toast}
    </div>
  );
}

export function FriendPaid({ code }: { code: string }) {
  const d = decodeLink(code);
  if (!d) return <BadLink />;
  return <PaidView d={d} onBack={() => (window.location.hash = `#/p/${code}`)} />;
}

function PaidView({ d, onBack }: { d: FriendLinkData; onBack: () => void }) {
  return (
    <div className="screen brown">
      <div className="hero" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', paddingTop: 60 }}>
        <div style={{ position: 'relative' }}>
          <Drawing name="bowl" size={150} onBrown />
          <span style={{ position: 'absolute', right: -4, bottom: 16, width: 52, height: 52, borderRadius: '50%', background: '#F3B565', border: '4px solid #4B2E1E', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="check" size={26} stroke="#000" width={3} />
          </span>
        </div>
        <h1 style={{ marginTop: 14, fontSize: 34, fontWeight: 800, letterSpacing: '-.02em' }}>Thanks, {d.friend}</h1>
        <p className="muted" style={{ margin: '8px 0 0', fontSize: 16, lineHeight: 1.4 }}>
          {d.org} will see it when the payment comes in. No screenshot needed.
        </p>
      </div>
      <div style={{ margin: '24px 20px 0', background: '#fff', borderRadius: 22, padding: '6px 18px' }}>
        <div className="toggle" style={{ height: 50, borderBottom: '1px solid #EEE7E1' }}><span className="muted">Paid to {d.org}</span><span style={{ fontWeight: 700 }}>{formatCents(d.cents)}</span></div>
        <div className="toggle" style={{ height: 50 }}><span className="muted">For</span><span style={{ fontWeight: 500 }}>{d.tab}</span></div>
      </div>
      <button className="textlink" onClick={onBack} style={{ color: '#F3B565', textAlign: 'center', marginTop: 16 }}>Haven't paid yet? Back to the QR</button>
      <div style={{ margin: '40px 24px', color: '#fff', display: 'flex', alignItems: 'center', gap: 14 }}>
        <span style={{ flex: 1, fontSize: 15, lineHeight: 1.35 }}>Always the one paying first? Split the bill and send links with Kosong. Free.</span>
        <a className="btn kaya small" href="/#/">Get Kosong</a>
      </div>
      <a href="/#/privacy" className="small" style={{ color: 'rgba(255,255,255,.7)', textAlign: 'center', display: 'block', margin: '-24px 0 32px' }}>How Kosong uses your data</a>
    </div>
  );
}

function BadLink() {
  return (
    <div className="screen brown">
      <div className="hero" style={{ paddingTop: 60, textAlign: 'center' }}>
        <Drawing name="bowl" size={110} onBrown />
        <h1 style={{ fontSize: 26, fontWeight: 800, marginTop: 12 }}>This link doesn't work</h1>
        <p className="muted" style={{ fontSize: 16 }}>It may have been cut off when it was copied. Ask the person who sent it for a new one.</p>
      </div>
    </div>
  );
}
