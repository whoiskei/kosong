import { useEffect, useState } from 'react';
import { Avatar, Icon, TopBar } from '../components/ui';
import { newId, store } from '../lib/store';
import { computeSplit, formatCents, type Person } from '../lib/split';
import type { Tab } from '../lib/types';

// Dish-first: every dish starts shared equally by everyone. Tap a dish to change who had it.
export function People({ tab }: { tab: Tab }) {
  const update = (fn: (t: Tab) => Tab) => store.updateTab(tab.id, fn);
  const [selected, setSelected] = useState<string | null>(null); // person tapped (to remove)
  const [openDish, setOpenDish] = useState<string | null>(null);
  const [adding, setAdding] = useState(tab.people.length < 2);
  const [newName, setNewName] = useState('');

  // Tabs saved by the earlier build may be in "evenly" mode: turn that into everyone-on-every-dish.
  useEffect(() => {
    if (tab.mode === 'even') update((x) => ({ ...x, mode: 'dish', dishes: x.dishes.map((d) => ({ ...d, who: x.people.map((p) => p.id) })) }));
  }, [tab.mode]); // eslint-disable-line react-hooks/exhaustive-deps

  const r = computeSplit(tab);
  const idx = (id: string) => tab.people.findIndex((p) => p.id === id);
  const label = (p: Person) => (p.isMe ? 'You' : p.name);
  const sel = tab.people.find((p) => p.id === selected);

  const addPerson = () => {
    const name = newName.trim();
    if (!name) return;
    const id = newId();
    update((x) => {
      const all = x.people.map((p) => p.id);
      // Someone new joins every dish that was shared by everyone.
      const dishes = x.dishes.map((d) => (all.every((a) => d.who.includes(a)) ? { ...d, who: [...d.who, id] } : d));
      return { ...x, people: [...x.people, { id, name }], dishes, status: { ...x.status, [id]: 'waiting' } };
    });
    setNewName('');
  };

  const removePerson = (id: string) => {
    update((x) => ({ ...x, people: x.people.filter((p) => p.id !== id), dishes: x.dishes.map((d) => ({ ...d, who: d.who.filter((w) => w !== id) })) }));
    setSelected(null);
  };

  const setWho = (dishId: string, who: string[]) => update((x) => ({ ...x, dishes: x.dishes.map((d) => (d.id === dishId ? { ...d, who } : d)) }));

  const summary = (who: string[], price: number) => {
    if (who.length === 0) return 'Nobody yet';
    const each = who.length > 1 ? `, ${formatCents(Math.round(price / who.length))} each` : '';
    if (who.length === tab.people.length && who.length > 1) return `Everyone${each}`;
    const names = who.map((w) => label(tab.people[idx(w)]));
    const list = names.length <= 2 ? names.join(' and ') : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
    return `${who.length === 1 ? 'Only ' : ''}${list}${each}`;
  };

  const covered = r.shares.find((s) => tab.people[idx(s.personId)]?.isMe)?.nudged ?? 0;
  const canNext = tab.people.length >= 2 && r.unassigned.length === 0 && r.totals.total > 0;

  return (
    <div className="screen">
      <TopBar back={`#/tab/${tab.id}/receipt`} title="Who had what" step="Step 2 of 3" />
      <div className="plain" style={{ paddingBottom: 320 }}>
        <h2 style={{ fontSize: 17 }}>Who's splitting</h2>
        <div style={{ marginTop: 12, display: 'flex', gap: 10, overflowX: 'auto', paddingBottom: 4 }}>
          {tab.people.map((p, i) => (
            <button key={p.id} type="button" aria-pressed={selected === p.id} onClick={() => setSelected(selected === p.id || p.isMe ? null : p.id)}
              style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 12, fontWeight: 500, minWidth: 56 }}>
              <Avatar person={p} index={i} size={52} ring={selected === p.id} />
              {label(p)}
            </button>
          ))}
          <button type="button" onClick={() => setAdding(true)} style={{ border: 0, background: 'transparent', padding: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, fontSize: 12, color: '#5F6472', minWidth: 56 }}>
            <span className="avatar" style={{ width: 52, height: 52, border: '2px dashed #C9C3BD' }}><Icon name="plus" size={20} stroke="#5F6472" /></span>
            Add
          </button>
        </div>
        {adding && (
          <form style={{ display: 'flex', gap: 8, marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); addPerson(); }}>
            <input className="input" autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Friend's name" aria-label="Friend's name" style={{ padding: '10px 14px' }} />
            <button className="btn small" type="submit">Add</button>
          </form>
        )}
        {sel && (
          <button className="textlink small" style={{ marginTop: 10, fontSize: 13, color: '#5F6472' }} onClick={() => removePerson(sel.id)}>Remove {sel.name} from this tab</button>
        )}

        <h2 style={{ fontSize: 17, marginTop: 24 }}>Dishes</h2>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 15, lineHeight: 1.4 }}>
          Every dish is shared equally by everyone. If only some people had something, like the beers, tap it and untick the others.
        </p>
        <div style={{ marginTop: 8 }}>
          {tab.dishes.map((d) => {
            const who = d.who.filter((w) => idx(w) >= 0);
            const isOpen = openDish === d.id;
            const everyone = who.length === tab.people.length;
            return (
              <div key={d.id} style={{ borderBottom: '1px solid #EEE7E1' }}>
                <button className="rowbtn" aria-expanded={isOpen} onClick={() => setOpenDish(isOpen ? null : d.id)}
                  style={{ minHeight: 58, display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0' }}>
                  <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                    <span style={{ fontSize: 16 }}>{d.name || 'Unnamed dish'}</span>
                    <span className="small" style={{ color: who.length === 0 ? '#8A4A00' : everyone ? '#5F6472' : '#7A4A2E', fontWeight: everyone ? 400 : 600 }}>{summary(who, d.priceCents)}</span>
                  </span>
                  <span style={{ fontSize: 15, fontWeight: 600 }}>{formatCents(d.priceCents)}</span>
                  <Icon name={isOpen ? 'down' : 'chevron'} size={18} stroke="#5F6472" />
                </button>
                {isOpen && (
                  <div style={{ padding: '2px 0 14px' }}>
                    <span className="small muted">Who shared this?</span>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginTop: 8 }}>
                      <button type="button" aria-pressed={everyone} onClick={() => setWho(d.id, tab.people.map((p) => p.id))}
                        style={chipStyle(everyone)}>Everyone</button>
                      {tab.people.map((p) => {
                        const on = who.includes(p.id);
                        return (
                          <button key={p.id} type="button" aria-pressed={on}
                            onClick={() => setWho(d.id, on ? who.filter((w) => w !== p.id) : [...who, p.id])}
                            style={chipStyle(on && !everyone, on)}>
                            {on && <Icon name="check" size={14} width={3} />}{label(p)}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        {r.unassigned.length > 0 && <div className="note" style={{ marginTop: 12 }}>Nobody is on {r.unassigned.map((d) => d.name || 'a dish').join(', ')} yet.</div>}
      </div>

      <div className="footer" style={{ background: 'transparent', padding: 0, borderTop: 0 }}>
        <div className="panel" style={{ paddingBottom: 'calc(20px + env(safe-area-inset-bottom))' }}>
          <span className="small muted">Each person pays{r.totals.service || r.totals.gst ? ', with service charge and GST' : ''}</span>
          <div style={{ marginTop: 10, display: 'flex', gap: 14, overflowX: 'auto' }}>
            {r.shares.map((s) => {
              const i = idx(s.personId);
              return (
                <div key={s.personId} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 56 }}>
                  <Avatar person={tab.people[i]} index={i} size={32} />
                  <span style={{ fontSize: 14, fontWeight: 700 }}>{formatCents(s.cents)}</span>
                </div>
              );
            })}
          </div>
          {covered > 0 && (
            <p className="small muted" style={{ margin: '10px 0 0', lineHeight: 1.4 }}>
              Some friends pay {covered === 1 ? 'a cent' : 'a few cents'} less, so every payment can be told apart. You cover {covered === 1 ? '1 cent' : `${covered} cents`}.
            </p>
          )}
          <a className="btn" style={{ marginTop: 14, ...(canNext ? {} : { pointerEvents: 'none' }) }} href={canNext ? `#/tab/${tab.id}/send` : undefined} aria-disabled={!canNext}>
            Next: send to the group
          </a>
          {tab.people.length < 2 && <p className="small muted" style={{ textAlign: 'center', margin: '8px 0 0' }}>Add the people you're splitting with.</p>}
        </div>
      </div>
    </div>
  );
}

function chipStyle(filled: boolean, ticked = filled): React.CSSProperties {
  return {
    height: 36, borderRadius: 18, padding: '0 14px', fontSize: 14, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6,
    border: ticked ? '1.5px solid #4B2E1E' : '1.5px solid #D9D0C8',
    background: filled ? '#4B2E1E' : ticked ? '#F6EEE7' : '#FFFFFF',
    color: filled ? '#FFFFFF' : '#000000',
  };
}
