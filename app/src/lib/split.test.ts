import { describe, expect, test } from 'vitest';
import { computeSplit, uniqueCents, totalsFor, formatCents, parseDollars, type Person, type Dish } from './split';
import { sampleTab } from './sample';

const ids = (r: ReturnType<typeof computeSplit>) => Object.fromEntries(r.shares.map((s) => [s.personId, s.cents]));

describe('Hup Lee sample', () => {
  const tab = sampleTab();
  const r = computeSplit(tab);

  test('receipt totals: $98.00, service $9.80, GST $9.70, total $117.50', () => {
    expect(r.totals).toMatchObject({ subtotal: 9800, service: 980, gst: 970, total: 11750 });
  });

  test('shares after unique cents (friends rounded down, organiser covers 2 cents)', () => {
    // Fair shares: You 23.26, Wei Jie 24.34, Aisyah 22.78, Priya 22.78, Marcus 24.34
    expect(ids(r)).toEqual({ me: 2328, wj: 2433, ai: 2277, pr: 2278, mc: 2434 });
    expect(r.shares.find((s) => s.personId === 'me')!.nudged).toBe(2);
  });

  test('shares add up to the total', () => {
    expect(r.shares.reduce((s, x) => s + x.cents, 0)).toBe(11750);
  });

  test('everyone is assigned', () => {
    expect(r.unassigned).toEqual([]);
  });
});

describe('unique cents', () => {
  const ppl = (n: number): Person[] => Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, isMe: i === 0 }));
  const payersUnique = (people: Person[], cents: number[]) => {
    const pay = cents.filter((c, i) => !people[i].isMe && c > 0);
    return new Set(pay).size === pay.length;
  };

  test('two clashing friends: the earlier one drops a cent, organiser covers it', () => {
    expect(uniqueCents(ppl(3), [1000, 600, 600])).toEqual([1001, 599, 600]);
  });

  test('$117.50 evenly 5 ways: 23.50, 23.49, 23.48, 23.47, organiser covers 6 cents', () => {
    const people = ppl(5);
    const r = computeSplit({ people, dishes: [{ id: 'd', name: 'Dinner', priceCents: 11750, who: people.map((p) => p.id) }], mode: 'dish', service: false, gst: false });
    expect(r.shares.map((s) => s.cents)).toEqual([2356, 2347, 2348, 2349, 2350]);
  });

  test('a lowered friend can push into the next one down, who also drops', () => {
    expect(uniqueCents(ppl(4), [500, 600, 600, 599])).toEqual([502, 599, 600, 598]);
  });

  test('nobody ever pays more than their fair share; totals kept; payers unique (random)', () => {
    let seed = 7;
    const rand = (n: number) => ((seed = (seed * 1103515245 + 12345) % 2147483648) % n);
    for (let t = 0; t < 500; t++) {
      const n = 2 + rand(9);
      const people: Person[] = Array.from({ length: n }, (_, i) => ({ id: 'p' + i, name: 'P' + i, isMe: i === 0 }));
      const dishes: Dish[] = Array.from({ length: 1 + rand(8) }, (_, i) => ({
        id: 'd' + i, name: 'D' + i, priceCents: 100 + rand(5000),
        who: rand(3) === 0 ? people.map((p) => p.id) : people.filter(() => rand(2) === 0).map((p) => p.id),
      }));
      const r = computeSplit({ people, dishes, mode: rand(4) === 0 ? 'even' : 'dish', service: rand(2) === 0, gst: rand(2) === 0 });
      const cents = r.shares.map((s) => s.cents);
      expect(cents.reduce((a, b) => a + b, 0)).toBe(r.totals.total);
      expect(payersUnique(people, cents)).toBe(true);
      r.shares.forEach((s, i) => (i === 0 ? expect(s.nudged).toBeGreaterThanOrEqual(0) : expect(s.nudged).toBeLessThanOrEqual(0)));
    }
  });
});

describe('totals and parsing', () => {
  test('no service charge, GST only', () => {
    expect(totalsFor(10000, false, true)).toMatchObject({ service: 0, gst: 900, total: 10900 });
  });
  test('receipt total override is used for the split', () => {
    expect(totalsFor(9800, true, true, 11751).total).toBe(11751);
  });
  test('formatCents', () => {
    expect(formatCents(2435)).toBe('$24.35');
    expect(formatCents(124000)).toBe('$1,240.00');
    expect(formatCents(5)).toBe('$0.05');
  });
  test('parseDollars', () => {
    expect(parseDollars('24.35')).toBe(2435);
    expect(parseDollars('$5')).toBe(500);
    expect(parseDollars('6.4')).toBe(640);
    expect(parseDollars('abc')).toBeNull();
    expect(parseDollars('1.234')).toBeNull();
  });
});
