// PayNow QR payload builder (SGQR / EMVCo merchant-presented format).
// Field layout follows public open-source PayNow QR generators, not an official
// spec we have read. The bank-app scan test is what confirms it works.
// Works as a plain <script> in the browser (window.PayNow) and in Node (require).

(function (root) {
  'use strict';

  // CRC-16/CCITT-FALSE: poly 0x1021, init 0xFFFF, no reflection, no final XOR.
  function crc16(str) {
    let crc = 0xffff;
    for (let i = 0; i < str.length; i++) {
      crc ^= str.charCodeAt(i) << 8;
      for (let b = 0; b < 8; b++) {
        crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
      }
    }
    return crc.toString(16).toUpperCase().padStart(4, '0');
  }

  // One Tag-Length-Value field. Length is a 2-digit count of characters.
  function tlv(id, value) {
    if (value.length > 99) throw new Error('Field ' + id + ' is longer than 99 characters');
    return id + String(value.length).padStart(2, '0') + value;
  }

  // Keep to plain printable ASCII so character count equals byte count.
  function cleanText(s, max) {
    return String(s || '')
      .replace(/[^\x20-\x7E]/g, '')
      .trim()
      .slice(0, max);
  }

  // "8123 4567", "+65 8123 4567", "6581234567" -> "+6581234567"
  function normaliseMobile(input) {
    const digits = String(input).replace(/[^\d]/g, '');
    let local = digits;
    if (digits.length === 10 && digits.startsWith('65')) local = digits.slice(2);
    if (!/^[3689]\d{7}$/.test(local)) {
      throw new Error('Mobile number should be 8 digits starting with 3, 6, 8 or 9');
    }
    return '+65' + local;
  }

  function normaliseUen(input) {
    const uen = String(input).replace(/\s/g, '').toUpperCase();
    if (!/^[0-9A-Z]{9,10}$/.test(uen)) throw new Error('UEN should be 9 or 10 letters and digits');
    return uen;
  }

  function formatAmount(amount) {
    const n = Number(amount);
    if (!Number.isFinite(n) || n <= 0) throw new Error('Amount must be more than $0');
    if (n > 999999.99) throw new Error('Amount is too large for a test');
    // Work in cents to avoid floating-point surprises like 24.349999.
    const cents = Math.round(n * 100);
    return (cents / 100).toFixed(2);
  }

  // yyyy-mm-dd or Date -> YYYYMMDD
  function formatExpiry(expiry) {
    if (!expiry) return null;
    const s = expiry instanceof Date ? expiry.toISOString().slice(0, 10) : String(expiry);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw new Error('Expiry date should look like 2026-12-31');
    return s.replace(/-/g, '');
  }

  /**
   * opts:
   *   proxyType  'mobile' | 'uen'
   *   proxy      the mobile number or UEN
   *   amount     number or string, e.g. 24.35
   *   editable   boolean, false = payer cannot change the amount
   *   reference  up to 25 printable ASCII characters (optional)
   *   expiry     'yyyy-mm-dd' (optional)
   *   name       payee name shown by some apps (optional, default "NA")
   */
  function buildPayload(opts) {
    const proxyType = opts.proxyType === 'uen' ? 'uen' : 'mobile';
    const proxy = proxyType === 'uen' ? normaliseUen(opts.proxy) : normaliseMobile(opts.proxy);
    const amount = formatAmount(opts.amount);
    const reference = cleanText(opts.reference, 25);
    const expiry = formatExpiry(opts.expiry);
    const name = cleanText(opts.name, 25) || 'NA';

    let merchant =
      tlv('00', 'SG.PAYNOW') +
      tlv('01', proxyType === 'uen' ? '2' : '0') +
      tlv('02', proxy) +
      tlv('03', opts.editable ? '1' : '0');
    if (expiry) merchant += tlv('04', expiry);

    let body =
      tlv('00', '01') + // payload format indicator
      tlv('01', '12') + // 12 = dynamic QR (amount set for this payment)
      tlv('26', merchant) +
      tlv('52', '0000') + // merchant category code, not used
      tlv('53', '702') + // currency: SGD
      tlv('54', amount) +
      tlv('58', 'SG') +
      tlv('59', name) +
      tlv('60', 'Singapore');
    if (reference) body += tlv('62', tlv('01', reference));

    const withCrcTag = body + '6304';
    return withCrcTag + crc16(withCrcTag);
  }

  // Split a payload back into fields, for display and tests.
  function parse(payload, nestedIds) {
    nestedIds = nestedIds || ['26', '62'];
    const out = [];
    let i = 0;
    while (i < payload.length) {
      const id = payload.slice(i, i + 2);
      const len = Number(payload.slice(i + 2, i + 4));
      if (!/^\d{2}$/.test(id) || !Number.isInteger(len)) throw new Error('Bad field at position ' + i);
      const value = payload.slice(i + 4, i + 4 + len);
      if (value.length !== len) throw new Error('Field ' + id + ' runs past the end');
      const field = { id, value };
      if (nestedIds.includes(id)) field.children = parse(value, []);
      out.push(field);
      i += 4 + len;
    }
    return out;
  }

  function crcIsValid(payload) {
    return crc16(payload.slice(0, -4)) === payload.slice(-4);
  }

  const api = { buildPayload, parse, crc16, crcIsValid, normaliseMobile };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.PayNow = api;
})(typeof window !== 'undefined' ? window : globalThis);
