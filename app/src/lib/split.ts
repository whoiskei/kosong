// Split maths. All money is integer cents.
//
// 1. Each person's share of the food: a dish is split evenly between the people who had it
//    (or the whole subtotal evenly, in "evenly" mode).
// 2. Service charge 10% on the subtotal, then GST 9% on subtotal + service (the Singapore way).
// 3. The final total is shared out in proportion to each person's food share, rounded to the
//    cent so the shares add up to the total exactly (largest remainder).
// 4. Unique cents: no two people who pay (everyone except the organiser) may have the same
//    amount, so a PayNow alert of an exact amount points at one person. Clashing friends are
//    only ever rounded DOWN, never up: nobody pays more than their fair share. The organiser
//    covers the few cents, so the total still matches the receipt.

export const MIN_GAP = 1;
export const SERVICE_RATE = 10; // percent
export const GST_RATE = 9; // percent

export interface Person {
  id: string;
  name: string;
  isMe?: boolean;
}

export interface Dish {
  id: string;
  name: string;
  priceCents: number;
  who: string[]; // person ids
}

export interface SplitInput {
  people: Person[];
  dishes: Dish[];
  mode: 'dish' | 'even';
  service: boolean;
  gst: boolean;
  totalOverrideCents?: number | null;
}

export interface Totals {
  subtotal: number;
  service: number;
  gst: number;
  computedTotal: number;
  total: number; // the one used for the split (override if given)
}

export interface Share {
  personId: string;
  foodCents: number; // food share before service and GST, rounded for display
  cents: number; // what they pay (or, for the organiser, their own share)
  nudged: number; // cents moved by the unique-cents step (0 if untouched)
}

export interface SplitResult {
  totals: Totals;
  shares: Share[];
  unassigned: Dish[]; // dishes nobody has been put on (dish mode only)
}

export function totalsFor(subtotal: number, service: boolean, gst: boolean, override?: number | null): Totals {
  const svc = service ? Math.round((subtotal * SERVICE_RATE) / 100) : 0;
  const g = gst ? Math.round(((subtotal + svc) * GST_RATE) / 100) : 0;
  const computedTotal = subtotal + svc + g;
  const total = override != null && override > 0 ? override : computedTotal;
  return { subtotal, service: svc, gst: g, computedTotal, total };
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b));
const lcm = (a: number, b: number) => (a / gcd(a, b)) * b;

export function computeSplit(input: SplitInput): SplitResult {
  const { people, dishes, mode } = input;
  const n = people.length;
  const unassigned = mode === 'dish' ? dishes.filter((d) => d.who.filter((id) => people.some((p) => p.id === id)).length === 0) : [];
  const counted = mode === 'dish' ? dishes.filter((d) => !unassigned.includes(d)) : dishes;
  const subtotal = counted.reduce((s, d) => s + d.priceCents, 0);
  const totals = totalsFor(subtotal, input.service, input.gst, input.totalOverrideCents);

  if (n === 0) return { totals, shares: [], unassigned };

  // Exact food shares in "units" (cents x L), where L makes every split a whole number.
  let L = mode === 'even' ? n : 1;
  const groups = counted.map((d) => (mode === 'even' ? people.map((p) => p.id) : d.who.filter((id) => people.some((p) => p.id === id))));
  for (const g of groups) L = lcm(L, g.length);
  const units = new Map<string, bigint>(people.map((p) => [p.id, 0n]));
  if (mode === 'even') {
    for (const p of people) units.set(p.id, BigInt(subtotal) * BigInt(L / n));
  } else {
    counted.forEach((d, i) => {
      const each = BigInt(d.priceCents) * BigInt(L / groups[i].length);
      for (const id of groups[i]) units.set(id, units.get(id)! + each);
    });
  }
  const totalUnits = BigInt(subtotal) * BigInt(L);

  // Share the total in proportion, largest remainder so it adds up exactly.
  const T = BigInt(totals.total);
  const rows = people.map((p, idx) => {
    const u = units.get(p.id)!;
    const num = totalUnits === 0n ? 0n : T * u;
    const floor = totalUnits === 0n ? 0n : num / totalUnits;
    const rem = totalUnits === 0n ? 0n : num % totalUnits;
    return { p, idx, u, cents: Number(floor), rem };
  });
  let left = totals.total - rows.reduce((s, r) => s + r.cents, 0);
  if (totalUnits > 0n) {
    const byRem = [...rows].sort((a, b) => (a.rem === b.rem ? a.idx - b.idx : a.rem > b.rem ? -1 : 1));
    for (let i = 0; left > 0; i = (i + 1) % byRem.length, left--) byRem[i].cents += 1;
  }

  const base = rows.map((r) => r.cents);
  const final = uniqueCents(people, base);

  return {
    totals,
    unassigned,
    shares: rows.map((r, i) => ({
      personId: r.p.id,
      foodCents: L === 0 ? 0 : Math.round(Number(r.u) / L),
      cents: final[i],
      nudged: final[i] - base[i],
    })),
  };
}

// Make payers' amounts unique by rounding clashing friends down a cent at a time.
// Returns new cents per person (same order). Nobody goes up. Among equal amounts, the person
// later in the list keeps the fair amount. The organiser (isMe) covers the cents taken off.
export function uniqueCents(people: Person[], cents: number[], gap = MIN_GAP): number[] {
  const out = [...cents];
  const payers = people
    .map((p, idx) => ({ idx, cents: cents[idx], isMe: !!p.isMe }))
    .filter((x) => !x.isMe && x.cents > 0)
    .sort((a, b) => b.cents - a.cents || b.idx - a.idx);
  let prev = Infinity;
  let covered = 0;
  for (const m of payers) {
    const amount = Math.min(m.cents, prev - gap);
    covered += m.cents - amount;
    out[m.idx] = amount;
    prev = amount;
  }
  const me = people.findIndex((p) => p.isMe);
  if (covered !== 0 && me >= 0) out[me] += covered;
  return out;
}

export const formatCents = (c: number) => {
  const sign = c < 0 ? '-' : '';
  const abs = Math.abs(c);
  const dollars = Math.floor(abs / 100).toLocaleString('en-SG');
  return `${sign}$${dollars}.${String(abs % 100).padStart(2, '0')}`;
};

// "24.35" / "$24.35" / "24" -> 2435; invalid -> null
export function parseDollars(s: string): number | null {
  const t = s.replace(/[$,\s]/g, '');
  if (!/^\d+(\.\d{0,2})?$/.test(t)) return null;
  const [d, c = ''] = t.split('.');
  return Number(d) * 100 + Number(c.padEnd(2, '0'));
}
