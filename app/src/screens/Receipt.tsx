import { useState } from 'react';
import { DRAWINGS, Drawing } from '../components/Drawing';
import { Icon, Switch, TopBar } from '../components/ui';
import { newId, store } from '../lib/store';
import { computeSplit, formatCents, parseDollars } from '../lib/split';
import type { Tab } from '../lib/types';

export function Receipt({ tab }: { tab: Tab }) {
  const update = (fn: (t: Tab) => Tab) => store.updateTab(tab.id, fn);
  // Price fields keep what was typed while typing ("6." stays "6."), then tidy up to "$6.00"
  // when the field is left. Commas and a typed "$" are fine.
  const [priceText, setPriceText] = useState<Record<string, string>>(() =>
    Object.fromEntries(tab.dishes.map((d) => [d.id, d.priceCents ? formatCents(d.priceCents) : ''])),
  );
  const [receiptText, setReceiptText] = useState(tab.totalOverrideCents ? formatCents(tab.totalOverrideCents) : '');
  const tidy = (v: string) => {
    const c = parseDollars(v);
    return c === null ? v : formatCents(c);
  };

  const r = computeSplit({ ...tab, mode: 'even' }); // totals only; who-had-what comes next
  const t = r.totals;
  const receiptCents = parseDollars(receiptText);
  const everyone = tab.people.map((p) => p.id);

  const addDish = () => {
    const id = newId();
    update((x) => ({ ...x, dishes: [...x.dishes, { id, name: '', priceCents: 0, who: everyone }] }));
    setPriceText((p) => ({ ...p, [id]: '' }));
    setTimeout(() => document.getElementById('dish-' + id)?.focus(), 0);
  };

  const hasDishes = tab.dishes.some((d) => d.priceCents > 0 && d.name.trim());
  const badPrice = tab.dishes.some((d) => priceText[d.id] && parseDollars(priceText[d.id]) === null);

  return (
    <div className="screen">
      <TopBar back="#/" title="Check the receipt" step="Step 1 of 3" />
      <div className="plain">
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="tile" style={{ width: 56, height: 56, borderRadius: 18, background: '#F6EEE7' }}>
            <Drawing name={tab.drawing} size={40} />
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <input className="input" aria-label="Tab name" value={tab.name} placeholder="Zi char, Friday" onChange={(e) => update((x) => ({ ...x, name: e.target.value }))} style={{ fontSize: 18, fontWeight: 700, padding: '8px 12px' }} />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 10 }} role="group" aria-label="Picture">
          {DRAWINGS.map((d) => (
            <button key={d.name} type="button" aria-label={d.label} aria-pressed={tab.drawing === d.name} onClick={() => update((x) => ({ ...x, drawing: d.name }))}
              className="tile" style={{ width: 44, height: 44, borderRadius: 14, background: d.tile, border: tab.drawing === d.name ? '2.5px solid #4B2E1E' : '2.5px solid transparent', padding: 0 }}>
              <Drawing name={d.name} size={30} />
            </button>
          ))}
        </div>
        <div className="row2" style={{ marginTop: 12 }}>
          <label className="field">Place<input className="input" value={tab.place} placeholder="Hup Lee" onChange={(e) => update((x) => ({ ...x, place: e.target.value }))} /></label>
          <label className="field">Date<input className="input" type="date" value={tab.date} onChange={(e) => update((x) => ({ ...x, date: e.target.value }))} /></label>
        </div>

        <div style={{ marginTop: 20, display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span className="muted" style={{ fontSize: 14 }}>{tab.dishes.length} {tab.dishes.length === 1 ? 'dish' : 'dishes'}. Receipt scanning comes later; type them in for now.</span>
        </div>
        <div style={{ marginTop: 4 }}>
          {tab.dishes.map((d) => (
            <div className="dish" key={d.id}>
              <input id={'dish-' + d.id} className="dname" aria-label="Dish" value={d.name} placeholder="Dish"
                onChange={(e) => update((x) => ({ ...x, dishes: x.dishes.map((y) => (y.id === d.id ? { ...y, name: e.target.value } : y)) }))} />
              <input className="dprice" aria-label={`Price of ${d.name || 'dish'}`} inputMode="decimal" placeholder="$0.00" value={priceText[d.id] ?? ''}
                style={parseDollars(priceText[d.id] ?? '') === null && priceText[d.id] ? { color: '#8A4A00' } : undefined}
                onChange={(e) => {
                  const v = e.target.value;
                  setPriceText((p) => ({ ...p, [d.id]: v }));
                  const c = parseDollars(v);
                  update((x) => ({ ...x, dishes: x.dishes.map((y) => (y.id === d.id ? { ...y, priceCents: c ?? 0 } : y)) }));
                }}
                onBlur={() => setPriceText((p) => ({ ...p, [d.id]: tidy(p[d.id] ?? '') }))} />
              <button className="iconbtn" aria-label={`Remove ${d.name || 'dish'}`} style={{ width: 36, height: 36, color: '#5F6472' }}
                onClick={() => update((x) => ({ ...x, dishes: x.dishes.filter((y) => y.id !== d.id) }))}>
                <Icon name="close" size={18} />
              </button>
            </div>
          ))}
          <button className="textlink" style={{ marginTop: 12, display: 'flex', alignItems: 'center', gap: 6 }} onClick={addDish}>
            <Icon name="plus" size={18} />Add dish
          </button>
        </div>

        <div style={{ marginTop: 18, display: 'flex', flexDirection: 'column', gap: 4, fontSize: 15 }}>
          <div className="toggle muted"><span>Subtotal</span><span>{formatCents(t.subtotal)}</span></div>
          <div className="toggle">
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Switch on={tab.service} label="Service charge 10%" onChange={(v) => update((x) => ({ ...x, service: v }))} />Service charge 10%</span>
            <span className="muted">{formatCents(t.service)}</span>
          </div>
          <div className="toggle">
            <span style={{ display: 'flex', alignItems: 'center', gap: 10 }}><Switch on={tab.gst} label="GST 9%" onChange={(v) => update((x) => ({ ...x, gst: v }))} />GST 9%{tab.service ? ', on top of service' : ''}</span>
            <span className="muted">{formatCents(t.gst)}</span>
          </div>
          <div className="toggle" style={{ fontSize: 20, fontWeight: 800, marginTop: 4 }}><span>Total</span><span>{formatCents(t.computedTotal)}</span></div>
          <label className="toggle" style={{ marginTop: 4 }}>
            <span className="muted">Total on the receipt (if different)</span>
            <input className="input" inputMode="decimal" placeholder={formatCents(t.computedTotal)} value={receiptText}
              onBlur={() => setReceiptText(tidy(receiptText))} style={{ width: 120, textAlign: 'right', padding: '8px 12px' }}
              onChange={(e) => {
                setReceiptText(e.target.value);
                const c = parseDollars(e.target.value);
                update((x) => ({ ...x, totalOverrideCents: c && c !== t.computedTotal ? c : null }));
              }} />
          </label>
          {receiptText && receiptCents !== null && receiptCents !== t.computedTotal && (
            <div className="note">Using the receipt's {formatCents(receiptCents)}. Shares are scaled so they add up to it. Worth checking for a missed dish first.</div>
          )}
          {(!receiptText || receiptCents === t.computedTotal) && t.subtotal > 0 && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 600 }} className="green small">
              <Icon name="check" size={16} stroke="#13803D" width={2.8} />Check this matches the receipt
            </span>
          )}
        </div>
      </div>
      <div className="footer" style={{ background: '#fff' }}>
        <a className="btn" href={hasDishes && !badPrice ? `#/tab/${tab.id}/people` : undefined} aria-disabled={!hasDishes || badPrice}
          style={!hasDishes || badPrice ? { pointerEvents: 'none' } : undefined}>
          Next: who had what
        </a>
      </div>
    </div>
  );
}
