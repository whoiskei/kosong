import { useState } from 'react';
import { Drawing } from '../components/Drawing';
import { store, useStore } from '../lib/store';
import { normaliseMobile } from '../lib/paynow';

export function Setup() {
  const { settings } = useStore();
  const [name, setName] = useState(settings?.name ?? '');
  const [paynow, setPaynow] = useState(settings?.paynow ?? '');
  const [tried, setTried] = useState(false);
  const validNumber = normaliseMobile(paynow) !== null;
  const ok = name.trim().length > 0 && validNumber;

  const save = () => {
    setTried(true);
    if (!ok) return;
    store.saveSettings({ name: name.trim(), paynow: paynow.trim() });
    window.location.hash = '#/';
  };

  return (
    <div className="screen brown">
      <div className="hero" style={{ paddingTop: 22 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 20, fontWeight: 800 }}>
          <Drawing name="bowl" size={30} onBrown />
          Kosong
        </div>
        <div style={{ display: 'flex', justifyContent: 'center', marginTop: 6 }}>
          <Drawing name="kopi" size={130} onBrown />
        </div>
        <h1 style={{ fontSize: 31, lineHeight: 1.12, fontWeight: 800, letterSpacing: '-.02em', marginTop: 6 }}>
          Stop chasing.
          <br />
          See who has paid.
        </h1>
        <p className="muted" style={{ margin: '12px 0 0', fontSize: 16, lineHeight: 1.4 }}>
          Split the bill and send each friend a link with their exact amount.
        </p>
      </div>
      <div className="sheet" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <h2>{settings ? 'Your details' : 'Set up'}</h2>
        <label className="field">
          Your name, as friends know you
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Alex" autoComplete="given-name" />
        </label>
        <label className="field">
          Your PayNow mobile number
          <input className="input" value={paynow} onChange={(e) => setPaynow(e.target.value)} placeholder="8123 4567" inputMode="tel" autoComplete="tel" />
        </label>
        {tried && !ok && <div className="note">{!name.trim() ? 'Add your name.' : 'PayNow number should be an 8-digit Singapore mobile number.'}</div>}
        <p className="small muted" style={{ margin: 0 }}>
          Kept on this device. When you send a tab, your name and number are saved online with it, so friends see them on their payment link.{' '}
          <a href="#/privacy">How Kosong uses your data</a>
        </p>
        <div className="list-row" style={{ borderBottom: 0 }}>
          <div className="main">
            <span className="name">Payment alerts</span>
            <span className="small muted">Ticking people off from your bank alerts comes in a later version. For now you tick them yourself.</span>
          </div>
        </div>
      </div>
      <div className="footer">
        <button className="btn" onClick={save}>
          {settings ? 'Save' : 'Start my first tab'}
        </button>
      </div>
    </div>
  );
}
