# Server-side per-user chart preferences — EdgeTerminal

## What the user asked for
"If I log in from mobile or PC, the last-modified chart state should stay saved —
reload or switch device and it should be how it was."

## Base
Built from the live repo HEAD as the user asked me to check it:
`7d098d9 "Fix four-chart grid layout"` (main).
Parents: `ddb5f99`, `9a00a3c`, `caa6ca8`, `f1c3438`, `7f7116e`. Nothing pushed.

## What changed

### New: `app/api/chart-preferences/route.ts`
- `GET` — returns the signed-in user's saved chart prefs
  `{ chartLayoutCount, timeframe, asset }`, or the defaults
  `{ chartLayoutCount: 1, timeframe: "15m", asset: "XAU/USD" }` when nothing
  is saved yet (or the table / database is unavailable — the page never breaks).
- `PATCH` — saves the prefs. Validates: layout count must be one of the
  layout picker's values (1, 2, 3, 4, 6, 8, 9, 12, 16), timeframe one of the
  app's timeframe values (1m, 5m, 10m, 15m, 30m, 1h, 4h, 1d, 1w, 1mo),
  asset one of XAU/USD, XAG/USD, BTC/USD; unknown fields are ignored; a
  provided known field with a bad value is rejected with 400. Partial PATCHes
  merge with the saved prefs, they do not wipe the other fields.
- Auth: the same session pattern as the other user routes — `requireUid`
  (Bearer session token, `lib/server/auth.ts`). Unauthenticated → 401, never
  a default user. Rate-limited with `enforceIpRateLimit` (GET 60/min,
  PATCH 30/min) and `Cache-Control: no-store` headers, like the other routes.
- If the `user_preferences` table cannot be created (e.g. the database user
  lacks CREATE permission), GET returns defaults and PATCH returns a clear
  503 (never a 500 that breaks the page).

### Changed: `lib/server/store.ts`
- New `ensureUserPreferencesTable()` — runs `CREATE TABLE IF NOT EXISTS
  user_preferences (...)` (same definition as db/schema.sql) once per server
  process, before the first read/write. This is what makes the feature work
  with no manual step: deploying the code is enough, the app creates the
  table itself on first use. If creation fails it is retried on the next
  call; reads/writes then fall back to the 42P01 behaviour above.

### Changed: `db/schema.sql`
- New table (safe to re-run, like the rest of the file):
  `user_preferences (user_id uuid REFERENCES users(id) ON DELETE CASCADE,
  key text, value jsonb, updated_at timestamptz, PRIMARY KEY (user_id, key))`.
- The chart prefs are stored as one row: key `"chart"`, value
  `{ chartLayoutCount, timeframe, asset }`.
- How it is applied on deploy: **no manual step.** The app creates the table
  itself on first use via `ensureUserPreferencesTable()` in
  `lib/server/store.ts` (see above). Running
  `psql "$DATABASE_URL" -f db/schema.sql` by hand is still fine and is the
  fallback if the app's database user cannot create tables — but it is not
  required. The app's DB user owns the database (created with
  `CREATE DATABASE edge_terminal OWNER edge_user`), so it has CREATE TABLE
  permission in the standard setup.

### Changed: `app/page.tsx`
- Chart state (`asset`, `tf`, `chartLayoutCount`, `chartTimeframes`) now
  initialises from a localStorage instant cache
  (`edge-terminal-chart-prefs`, validated values only) instead of hard-coded
  defaults, so the first paint already shows the last state.
- New load effect (same `onAuthStateChanged` + Bearer token pattern as the
  feature-access loader): once logged in, it fetches `/api/chart-preferences`
  once per login and applies layout count / timeframe (all panes) / asset.
  While loading, the local values stay put — nothing flashes or resets.
  Logged out, the route is never called.
- New save indicator in the chart header (next to the layout picker): the
  save used to be silent, so there was no way to tell whether it worked.
  It now shows a small status with a coloured dot — "Saving…" (yellow)
  while the save is in flight, "Synced HH:MM" (green) once the server
  confirms it, "Not synced" (red) if the server save failed (the layout is
  still saved on this device), "Local only" (grey) when signed out, and
  "Not synced yet" before the first confirmed sync. Hovering shows what it
  means. The status is only "Synced" when the server actually answered OK —
  it is never faked from the local copy.
- New save effect: on every change to layout count / timeframe / asset it
  writes the localStorage cache immediately and saves to the server debounced
  ~500ms. A failed save no longer fails silently — it sets the status to
  "Not synced" and never breaks the UI. It never saves before the server
  prefs were loaded, so local defaults can never overwrite the server values.
- NOT changed: the chart display mode fetch (tradingview/edge/both stays a
  global platform setting controlled by the admin), the admin flow, the layout
  picker options, the 2x2 grid CSS, and the AI analyst removal.

## Verification (on a copy of HEAD 7d098d9)
- `npm ci --ignore-scripts`: exit 0
- `npx tsc --noEmit`: exit 0
- `npm run build`: exit 0, 14/14 pages
- `npm run test:market-intelligence`: 54 pass, 1 fail — the known pre-existing
  `engine-contract.test.cjs` ENOENT (missing `.env.example`), fails identically
  on the untouched base, so no regression from this feature.
- Diff sanity check (read, not run): GET returns defaults when no prefs exist;
  PATCH rejects a bad layout count / timeframe / asset with 400 and ignores
  unknown fields; the page never calls the route when logged out; the save
  effect cannot run before the load completes.

## Honest limits
- No live Postgres and no live login exist here, so the route was type- and
  build-verified only. The actual cross-device behaviour (log in on mobile,
  change layout, log in on PC, see the same layout) has NOT been checked live.
- Anything changed INSIDE a TradingView chart — its own toolbar timeframe,
  drawings, indicators — is stored by TradingView per browser and will NOT
  follow across devices. Only the app-level layout count, timeframe and asset
  follow. (The per-pane timeframes in the 2/4-chart grid come from the
  TradingView widget's own toolbar inside each pane.)
- If two devices change the prefs at the same time, the last write wins —
  there is no merge/conflict handling.

## Still unconfirmed
- Portainer deploy of this feature and a live login check on mobile and PC.
  No manual database step is needed anymore — the table is created by the
  app on first use.

## Apply
1. Replace/add the files in this zip at their repo paths.
2. Commit, push, Pull + redeploy in Portainer. (No database step.)
3. How to tell it saved: change the layout/timeframe/asset and watch the
   small status next to the layout picker in the chart header — it flips to
   "Synced HH:MM" when the server confirms the save. Then log in on another
   device and confirm the same state appears. (Developer check: in the
   browser's Network tab, changing the layout sends a PATCH to
   /api/chart-preferences that answers 200.)
