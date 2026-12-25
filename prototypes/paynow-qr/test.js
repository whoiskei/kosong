// Run with: npm test
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { buildPayload, parse, crc16, crcIsValid, normaliseMobile } = require('./paynow.js');

const base = { proxyType: 'mobile', proxy: '+65 8123 4567', amount: 24.35, editable: false, reference: 'Kosong test 1' };
const field = (fields, id) => fields.find((f) => f.id === id);

test('CRC matches the published CRC-16/CCITT-FALSE check value', () => {
  assert.equal(crc16('123456789'), '29B1');
});

test('payload has the expected fields in order', () => {
  const p = buildPayload(base);
  const fields = parse(p);
  assert.deepEqual(fields.map((f) => f.id), ['00', '01', '26', '52', '53', '54', '58', '59', '60', '62', '63']);
  assert.equal(field(fields, '00').value, '01');
  assert.equal(field(fields, '01').value, '12');
  assert.equal(field(fields, '53').value, '702');
  assert.equal(field(fields, '54').value, '24.35');
  assert.equal(field(fields, '58').value, 'SG');
  const m = field(fields, '26').children;
  assert.deepEqual(m.map((f) => [f.id, f.value]), [['00', 'SG.PAYNOW'], ['01', '0'], ['02', '+6581234567'], ['03', '0']]);
  assert.equal(field(fields, '62').children[0].value, 'Kosong test 1');
  assert.ok(crcIsValid(p));
});

test('editable flag, expiry and UEN', () => {
  const p = buildPayload({ ...base, editable: true, expiry: '2026-12-31', proxyType: 'uen', proxy: '201912345k' });
  const m = field(parse(p), '26').children;
  assert.deepEqual(m.map((f) => [f.id, f.value]), [['00', 'SG.PAYNOW'], ['01', '2'], ['02', '201912345K'], ['03', '1'], ['04', '20261231']]);
});

test('amounts are always 2 decimals and rounded to the cent', () => {
  for (const [input, want] of [[24.35, '24.35'], ['5', '5.00'], [0.1 + 0.2, '0.30'], [22.789, '22.79']]) {
    assert.equal(field(parse(buildPayload({ ...base, amount: input })), '54').value, want);
  }
  assert.throws(() => buildPayload({ ...base, amount: 0 }));
  assert.throws(() => buildPayload({ ...base, amount: 'abc' }));
});

test('no reference means no field 62', () => {
  const ids = parse(buildPayload({ ...base, reference: '' })).map((f) => f.id);
  assert.ok(!ids.includes('62'));
});

test('reference is trimmed to 25 plain characters', () => {
  const p = buildPayload({ ...base, reference: 'Zi char Friday — Marcus owes for the prawns' });
  const ref = field(parse(p), '62').children[0].value;
  assert.ok(ref.length <= 25);
  assert.match(ref, /^[\x20-\x7E]+$/);
});

test('mobile numbers in common formats', () => {
  for (const s of ['81234567', '8123 4567', '+65 8123 4567', '6581234567', '+65-8123-4567']) {
    assert.equal(normaliseMobile(s), '+6581234567');
  }
  assert.throws(() => normaliseMobile('1234567'));
  assert.throws(() => normaliseMobile('71234567'));
});

test('a changed character breaks the CRC', () => {
  const p = buildPayload(base);
  assert.ok(!crcIsValid(p.replace('24.35', '24.36')));
});
