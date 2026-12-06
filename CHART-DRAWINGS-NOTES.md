# Server-side per-user Edge chart drawings — EdgeTerminal

## What the user asked for
"If I draw on the Edge chart (trendline, fib, label, box…), the drawings
should save to my account and follow me across devices — same as the chart
layout does now."

## Base
Built from the live repo HEAD as the user asked me to check it:
`7d098d9 "Fix four-chart grid layout"` (main), plus the chart-prefs feature
already in this copy (app/api/chart-preferences/route.ts, per-pane
timeframes, header sync chip, user_preferences auto-create).

## What already existed (no new chart was built)
The Edge chart (components/edge-lightweight-chart.tsx, lightweight-charts
5.0.8, candles from the app's own cTrader/Exness broker feed) already had
the full drawing system: trend / horizontal / vertical lines, label (prompt
text), fib + fib-extension (0/.236/.382/.5/.618/.786/1 and extension ratios),
rectangle, circle, ellipse, triangle, arrows, path, brush/highlighter, with
undo/redo, click-to-select, drag-to-move, delete and lock — drawn as an SVG
overlay. The toolbar lives in components/edge-chart-studio.tsx. What was
missing was only the saving: drawings lived in localStorage only, key
`edge-terminal-chart-drawings:${symbol}`, per browser. This delivery adds
the server side of that storage. No drawing behaviour changed.

## What changed

### New: `app/api/chart-drawings/route.ts`
- `GET ?symbol=XAU/USD` — returns the signed-in user's saved drawings for
  that symbol as `{ drawings: [...] }`, or `{ drawings: null }` when nothing
  was ever saved (or the table is missing). Null is deliberate: the client
  must be able to tell "never saved" from "saved empty" — an empty array is
  a deliberate clear (e.g. Clear drawings), null means keep the local list.
- `PATCH` — body `{ symbol, drawings }` replaces the whole drawing list for
  that symbol (drawings are a full snapshot, not a merge). Validates:
  symbol must be XAU/USD, XAG/USD or BTC/USD; drawings must be an array of
  at most 1000 items and at most ~1MB JSON; each item must be an object with
  a valid tool from the Edge chart's DrawTool union (no "cursor"), a finite
  numeric id, present t1/t2 times (epoch number, ISO string or
  lightweight-charts BusinessDay object) and finite numeric p1/p2 prices;
  optional t3/p3, points (each { time, price }), text (string, max 500
  chars) and locked (boolean) are validated the same way; unknown fields are
  stripped. One bad item rejects the whole save with 400, so a corrupt
  client can never poison the stored drawings.
- Auth: the same session pattern as the chart-prefs route — `requireUid`
  (Bearer session token). Unauthenticated → 401, never a default user.
  Rate-limited with `enforceIpRateLimit` (GET 60/min, PATCH 30/min) and
  `Cache-Control: no-store` headers.
- Stored under the existing `user_preferences` table, key
  `drawings:${symbol}`, via the existing `getUserPreference` /
  `setUserPreference` helpers — no new table, no schema change. Missing
  table → GET returns null, PATCH returns a clear 503, never a 500.

### Changed: `components/edge-lightweight-chart.tsx`
- Drawings still initialise from the localStorage instant cache exactly as
  before (per symbol, not per timeframe — one drawing set per symbol shows
  on all panes/timeframes, TradingView-style), and localStorage is still
  written on every change and is the only store when logged out.
- New load effect (same `onAuthStateChanged` + Bearer token pattern as the
  chart-prefs loader): once logged in, it fetches `/api/chart-drawings`
  once per login + symbol and applies the server drawings when the server
  actually has them. On a `null` response it keeps the local drawings
  exactly as they are and does NOT mark "synced". "Synced" is set only when
  the server returned real saved drawings. Logged out, the route is never
  called.
- New save effect: on every change to the drawings it PATCHes to the server
  debounced ~500ms, fire-and-forget — a failed save never breaks the chart.
  It is guarded by a per-login+symbol ready key (`${uid}:${symbol}`): the
  guard is cleared whenever the symbol changes and is only set once that
  symbol's server load has answered (null or a real list). A failed load
  deliberately leaves it unset, so a later change cannot overwrite the
  server's drawings before a load has answered. This is the guard that stops
  the trap the chart-prefs feature hit: an empty local list on a fresh
  browser can never wipe the server's drawings.
- Click-to-save: the new sync status in the toolbar is a button. Clicking it
  saves the current drawings to the server right now (no debounce, any
  pending debounced save is cancelled first) and updates the "Synced HH:MM"
  time on success. Signed out, or before the server load finished, it does
  nothing — never clobber the server.
- New save status in the Edge chart's toolbar (before the feed badge), same
  labels as the header chip: "Saving…" (yellow) while the save is in
  flight, "Synced HH:MM" (green) once the server confirms it, "Not synced"
  (red) if the server save failed (drawings are still saved on this
  device), "Local only" (grey) when signed out, "Not synced yet" before the
  first confirmed sync. Hovering shows what it means. The status is only
  "Synced" when the server actually answered OK — it is never faked from
  the local copy.
- NOT changed: the drawing tools themselves, undo/redo, selection,
  drag-to-move, delete, lock, the SVG overlay rendering, the chart data
  feed, the TradingView panes, the chart display mode, and the chart-prefs
  route/page wiring.

### Not changed
- `lib/server/store.ts` and `db/schema.sql` — the `user_preferences` table
  and its auto-create from the chart-prefs delivery are reused as-is.
- `components/edge-chart-studio.tsx` — no change needed; the toolbar and
  drawing-tool state already live there and the chart component owns the
  drawings state.

## Multi-pane note
Each Edge pane is its own component instance with its own drawings state
for the same symbol. Cross-pane live sync is out of scope: if you draw a
trendline in pane 1, it appears in pane 2 after a reload (both read the
same server row for that symbol) — not instantly while both are open. Each
pane's sync status reflects only that pane's save state. If two panes save
at the same time, the last write wins.

## How to use it
The drawings live on the Edge chart, not the TradingView panes — the free
TradingView embed cannot be read or saved by the app, so its drawings stay
per browser. Switch the chart mode to **Edge** (or **Both**, which shows
TradingView and Edge side by side in each pane) in the Admin panel →
Chart tab. Draw with the toolbar on the left of the Edge chart; the sync
status in the chart toolbar shows when the drawings are saved to your
account. Drawings are per symbol: a trendline drawn on XAU/USD shows on
every timeframe and pane for XAU/USD.

## Verification (on a copy of HEAD 7d098d9 + chart-prefs)
- `npm ci --ignore-scripts`: exit 0
- `npx tsc --noEmit`: exit 0
- `npm run build`: exit 0, 14/14 pages
- `npm run test:market-intelligence`: 54 pass, 1 fail — the known pre-existing
  `engine-contract.test.cjs` ENOENT (missing `.env.example`), fails identically
  on the untouched base, so no regression from this feature.
- Diff sanity check (read, not run): GET with no row returns
  `{ drawings: null }` and the client does not clobber local drawings; a
  load of real drawings applies them and only then shows "Synced"; a fresh
  browser with empty local drawings cannot wipe server drawings (the
  per-login+symbol ready guard stays unset until the load answers); PATCH
  rejects a bad tool / oversized body with 400; the chart never calls the
  route when logged out; undo/redo, selection, drag-to-move and all drawing
  tools are untouched.

## Honest limits
- No live Postgres and no live login exist here, so the route was type- and
  build-verified only. The actual cross-device behaviour (draw on PC, log in
  on mobile, see the same drawings) has NOT been checked live.
- TradingView panes' drawings still cannot be saved — the free widgetembed
  iframe is cross-origin and exposes no API. Only the Edge chart's drawings
  sync. (The licensed TradingView Charting Library would support server-side
  chart storage, but that is a much bigger rebuild and was not part of this
  task.)
- Cross-pane live sync is out of scope (see above) — other panes pick
  drawings up on reload.
- If two devices change the drawings at the same time, the last write wins —
  there is no merge/conflict handling.

## Still unconfirmed
- Portainer deploy of this feature and a live draw-on-PC / see-on-mobile
  check. No manual database step is needed — the `user_preferences` table
  is created by the app on first use (from the chart-prefs delivery).

## Apply
1. Replace/add the files in this zip at their repo paths.
2. Commit, push, Pull + redeploy in Portainer. (No database step.)
3. Switch the chart mode to Edge (or Both) in Admin → Chart. Draw a
   trendline on XAU/USD, watch the toolbar status flip to "Synced HH:MM",
   then reload — the drawing should still be there — and log in on another
   device to confirm the same drawings appear.
