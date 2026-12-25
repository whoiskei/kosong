import { describe, expect, test } from 'vitest';
import { buildPayload, crc16, normaliseMobile, transferNote } from './paynow';
import { decodeLink, encodeLink, linkDataFor, type FriendLinkData } from './link';
import { sampleTab } from './sample';

describe('paynow', () => {
  test('CRC check value', () => expect(crc16('123456789')).toBe('29B1'));
  test('same payload as the prototype that passed the bank test', () => {
    // From prototypes/paynow-qr, decoded by macOS on 9 Dec 2026.
    expect(buildPayload({ mobile: '8123 4567', amountCents: 13, reference: 'Kosong test 1' })).toBe(
      '00020101021226380009SG.PAYNOW010100211+65812345670301052040000530370254040.135802SG5902NA6009Singapore62170113Kosong test 16304E3DA',
    );
  });
  test('mobile formats', () => {
    expect(normaliseMobile('+65 8123 4567')).toBe('+6581234567');
    expect(normaliseMobile('1234')).toBeNull();
  });
  test('rejects zero amount', () => expect(() => buildPayload({ mobile: '81234567', amountCents: 0 })).toThrow());
});

describe('friend link', () => {
  test('short link round trip: keeps what the friend page needs, drops dishes and date', () => {
    const d: FriendLinkData = { v: 1, tab: 'Zi char 炒饭', place: 'Hup Lee', date: '2026-12-04', org: 'Alex', paynow: '+65 8123 4567', friend: 'Marcus', cents: 2435, dishes: [['Rice ×5', 100]] };
    expect(decodeLink(encodeLink(d))).toEqual({ ...d, paynow: '81234567', date: '', dishes: [] });
    expect(encodeLink(d).length).toBeLessThan(90);
  });
  test('old long links (sent before 14 Dec 2026) still open', () => {
    const old = { v: 1, tab: 'supper', place: '', date: '2026-12-14', org: 'alex', paynow: '81234567', friend: 'mei', cents: 5031, dishes: [['Dishes', 3000]] };
    const code = btoa(JSON.stringify(old)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    expect(decodeLink(code)).toEqual(old);
  });
  test('transfer note is "{tab} {friend}", within 25 characters', () => {
    expect(transferNote('supper', 'mei')).toBe('supper mei');
    expect(transferNote('Zi char at Hup Lee, Friday night', 'Wei Jie')).toBe('Zi char at Hup Le Wei Jie');
    expect(transferNote('Zi char at Hup Lee, Friday night', 'Wei Jie').length).toBe(25);
  });
  test('garbage gives null', () => expect(decodeLink('not-a-link')).toBeNull());
  test("Marcus's link from the sample tab", () => {
    const d = linkDataFor(sampleTab(), 'mc', 'Alex', '81234567')!;
    expect(d.cents).toBe(2434);
    expect(d.dishes.map((x) => x[0])).toEqual(['Cereal prawns', 'Sambal kangkong', 'Beef hor fun', 'Salted egg sotong', 'Rice ×5', 'Coconut ×2']);
    expect(d.dishes.find((x) => x[0] === 'Coconut ×2')![1]).toBe(450);
  });
});
