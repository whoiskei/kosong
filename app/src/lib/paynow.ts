// PayNow QR payload (SGQR / EMVCo). Ported from prototypes/paynow-qr/paynow.js,
// which was tested on 10 Dec 2026: UOB and POSB fill in the amount and lock it.
// The reference (field 62) does NOT reach the organiser's alerts, so matching can't use it.

export function crc16(str: string): string {
  let crc = 0xffff;
  for (let i = 0; i < str.length; i++) {
    crc ^= str.charCodeAt(i) << 8;
    for (let b = 0; b < 8; b++) crc = crc & 0x8000 ? ((crc << 1) ^ 0x1021) & 0xffff : (crc << 1) & 0xffff;
  }
  return crc.toString(16).toUpperCase().padStart(4, '0');
}

const tlv = (id: string, value: string) => {
  if (value.length > 99) throw new Error(`Field ${id} is too long`);
  return id + String(value.length).padStart(2, '0') + value;
};

const clean = (s: string | undefined, max: number) =>
  String(s ?? '').replace(/[^\x20-\x7E]/g, '').trim().slice(0, max);

// "8123 4567" / "+65 8123 4567" / "6581234567" -> "+6581234567"; null if not a SG mobile
export function normaliseMobile(input: string): string | null {
  const digits = input.replace(/\D/g, '');
  const local = digits.length === 10 && digits.startsWith('65') ? digits.slice(2) : digits;
  return /^[3689]\d{7}$/.test(local) ? '+65' + local : null;
}

export interface PayNowOptions {
  mobile: string; // any common format
  amountCents: number;
  editable?: boolean;
  reference?: string;
  name?: string;
}

export function buildPayload(o: PayNowOptions): string {
  const proxy = normaliseMobile(o.mobile);
  if (!proxy) throw new Error('PayNow number should be an 8-digit SG mobile number');
  if (!Number.isInteger(o.amountCents) || o.amountCents <= 0) throw new Error('Amount must be more than $0');
  const amount = (o.amountCents / 100).toFixed(2);
  const reference = clean(o.reference, 25);
  const merchant = tlv('00', 'SG.PAYNOW') + tlv('01', '0') + tlv('02', proxy) + tlv('03', o.editable ? '1' : '0');
  let body =
    tlv('00', '01') + tlv('01', '12') + tlv('26', merchant) + tlv('52', '0000') + tlv('53', '702') +
    tlv('54', amount) + tlv('58', 'SG') + tlv('59', clean(o.name, 25) || 'NA') + tlv('60', 'Singapore');
  if (reference) body += tlv('62', tlv('01', reference));
  const withTag = body + '6304';
  return withTag + crc16(withTag);
}

// The note the friend's bank app shows on the transfer: "{tab} {friend}", e.g. "supper mei".
// Bank references take 25 plain characters, so the tab name is cut first, keeping the friend's name.
export function transferNote(tab: string, friend: string): string {
  const f = clean(friend, 25);
  const t = clean(tab, Math.max(0, 24 - f.length));
  return t ? `${t} ${f}` : f;
}
