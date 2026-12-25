# Kosong

A bill-splitting web app for Singapore. You enter the dishes, tap who shared what, and each friend gets a link with their exact amount and a PayNow QR code. Friends don't install anything or sign up.

![Home, who had what, and a tab showing who has paid](screenshots/app.png)

The screenshots use sample data. Test version: https://kosong.kosongsg.workers.dev

## How it works

- **Service charge and GST the local way:** 10% service, then 9% GST on top.
- **Payments in a tab can be told apart.** When friends would owe the same amount, some are rounded down by a few cents so that no two match, and the organiser covers the difference. The total still matches the receipt.
- **The amount is locked in the QR code.** I tested it with the UOB and POSB apps.
- **"I've paid" isn't proof.** When a friend taps it, the organiser sees "Says paid" and is told to check the bank before marking it.
- **No money passes through Kosong.** Friends pay the organiser directly in their own bank app.

## Not built yet

- Scanning a receipt. Dishes are typed in for now.
- Ticking people off automatically from bank alerts. The "Bank alert" labels only appear in the sample tab.
- Weekly groups, which appear in some of the design mock-ups.

## Privacy and safety

The organiser's tabs stay in their browser. To make the short friend links work, names, dishes, amounts and the organiser's PayNow number are stored online and deleted 90 days after the last change. Anyone with a friend's link can open that friend's page.

Kosong is a test version with no accounts, so it can't check who made a link. Friends should confirm the name their bank app shows before paying.

## Run it

```
cd app
npm install
npx wrangler d1 migrations apply kosong --local
npm run dev
npm test
```

More detail is in [app/README.md](app/README.md).

## What's in here

- `app/`: the web app (React, TypeScript) and its backend (Cloudflare Workers and D1)
- `prototypes/paynow-qr/`: the first test, checking that a PayNow QR can hold a fixed amount
- `canvas-files/`, `screenshots/`, `scripts/`: design mock-ups, including directions I dropped

Written with Claude Code.
