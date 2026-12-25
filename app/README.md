# Kosong app

Organiser screens plus the friend's payment page. No accounts: the organiser's tabs live in the browser (localStorage), and a small backend serves the short friend links. If the backend can't be reached, the app falls back to longer links that carry their own data.

## Run it
```
cd app
npm install        # first time only
npm run dev        # prints a Local and a Network address
```
- On the Mac: open the Local address (http://localhost:5173).
- On your iPhone, same Wi-Fi: open the Network address it prints (http://192.168.x.x:5173). If macOS asks whether to allow incoming connections for node, allow it.
- Stop with Ctrl+C.

## Check it
```
npm test           # split maths, PayNow payload, friend links, click-through of the screens
npm run check      # TypeScript
```

## What works
- Set up: your name + PayNow mobile (kept in this browser until you send a tab, then also shown on the friends' pages).
- Home: the open tab's amount left, tabs list. A sample tab (Hup Lee zi char) is preloaded; "Reset the sample tab" puts it back.
- New tab: check receipt (type dishes; service 10% and GST 9% toggles; receipt total override) → who had what (by dish or evenly) → send (share or copy the group message, copy or open each person's link).
- Tab detail: who's paid, tap a person to mark paid, remind (copies a message), open their link.
- Friend page: amount, PayNow QR (locked amount), save QR, copy number, "I've paid", what you had.
- Unique cents: no two friends pay the same amount; clashes are rounded down and the organiser covers the difference. The sample gives $23.28 / $24.33 / $22.77 / $22.78 / $24.34.

## Not yet
- No automatic matching from bank alerts.
- No receipt scanning (typed in for now).
- Links made on the local copy (localhost / 192.168...) only open on the same Wi-Fi. Use the live site for real friends.
- Amounts aren't yet kept unique across different open tabs.

## Live site

https://kosong.kosongsg.workers.dev (Cloudflare Workers, free plan; search engines blocked while testing).

```
npm run deploy     # runs the tests, builds, then uploads to Cloudflare
```

Needs `npx wrangler login` once on this Mac. Config: `wrangler.jsonc`.

## Backend

`worker/api.ts` runs on Cloudflare for `/api/*` only (short friend links and "I've paid"), with the D1 database `kosong`. Tables: `migrations/`.

```
npx wrangler d1 migrations apply kosong --local    # once, for npm run dev
npx wrangler d1 migrations apply kosong --remote   # after adding a migration, before deploying
```

`npm run dev` runs the backend too, with a local copy of the database.

