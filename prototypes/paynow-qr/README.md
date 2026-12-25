# PayNow QR test

Checks the riskiest assumption before building Kosong: that a PayNow QR can carry a fixed, locked amount (and a reference) that SG bank apps respect.

## Use it
1. Double-click `index.html` (or run `open index.html` in this folder). No server needed.
2. Type your PayNow mobile number, scan the screen with each bank app, follow "How to test" on the page.
3. Press "Copy results" to keep a note of what each bank app did.

Nothing leaves the browser. Results are kept in this browser's local storage only.

## Files
- `paynow.js`: builds the PayNow payload (EMVCo/SGQR fields + CRC-16 checksum). Field layout follows public open-source PayNow generators, not an official spec we've read; the bank scan is the real test.
- `test.js`: `npm test` runs the payload checks.
- `index.html`: the test page. Draws the QR with `qrcode-generator` (MIT, in `node_modules`, run `npm install` if missing).

Checked on 9 Dec 2026: tests pass, and QR codes drawn by the same library decode back to the exact payload with macOS's built-in QR reader. On 10 Dec 2026 the QR also worked in the UOB and POSB apps, with the amount filled in and locked. The reference did not show up in the incoming payment alerts, which is why Kosong tells payments apart by amount. OCBC is not tested yet.
