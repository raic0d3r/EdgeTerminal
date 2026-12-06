# Multi-Chart Layout — EdgeTerminal

## Base

Built only from the code the user sent — no GitHub / HEAD check, nothing pushed.
Base: his zip (HEAD 7f7116e as he stated) + the two 2026-12-01 fixes
(alignment + zones) + the 2026-12-02 AI Trade Analyst feature, all already
applied in the work copy. This change builds on top of that copy.

## What the user asked for

His screenshot showed the TradingView chart area divided by red lines into
4 quadrants. He wants an option for how many charts to show:
- 1 chart = current single chart
- 2 charts = side by side, 15m + 1h
- 4 charts = 2x2 grid, 15m / 1h / 4h / 1D, exactly as he drew it

## Important finding: a layout picker already existed

The sent code already had a chart-layout picker (grid icon in the chart
header) offering 1, 2, 3, 4, 6, 8, 9, 12, 16 charts — but it did NOT do
what he asked:
- Every pane used the same timeframe (`chartTimeframes[index]`, all set
  together by the timeframe buttons), so 4 charts meant four identical
  15m charts.
- The 4-chart grid was 3 columns wide, not the 2x2 he drew.
- The layout choice was not saved anywhere (reset to 1 on reload).
- Panes had no timeframe label, so you could not tell which was which.

This update fixes those four things and nothing else.

## What changed

### app/page.tsx (changed)
- `chartLayoutCount` is now typed `1 | 2 | 4`, loaded from localStorage
  key `edge-terminal-chart-layout` on first render (invalid values fall
  back to 1) and saved back on every change, so the layout survives
  reloads.
- The layout picker in the chart header (grid icon, next to the timeframe
  buttons) now offers only 1, 2, 4 — the other counts are gone.
- New `MULTI_CHART_TIMEFRAMES`: `{ 2: ["15m", "1h"], 4: ["15m", "1h", "4h", "1d"] }`
  and helper `chartPaneTimeframe(index)`:
  - TradingView mode, layout 2: pane 1 = 15m (left), pane 2 = 1h (right).
  - TradingView mode, layout 4: top-left 15m, top-right 1h,
    bottom-left 4h, bottom-right 1D.
  - Layout 1: the selected timeframe, exactly as before.
  - Edge and "both" display modes: unchanged — they still use
    `chartTimeframes[index]` per pane, as before.
- In TradingView mode with 2 or 4 charts, each pane gets a small label
  above the chart: symbol + timeframe, e.g. "XAU/USD · 15m", "XAU/USD · 1D".
  No label in 1-chart mode, so single-chart behaviour is unchanged.
- Intervals go through the existing `intervalMap` (15m → "15", 1h → "60",
  4h → "240", 1d → "D") — no new interval values invented. Symbol mapping
  unchanged (XAU/USD → OANDA:XAUUSD, XAG/USD → OANDA:XAGUSD,
  BTC/USD → COINBASE:BTCUSD). Still the same iframe embed in
  `components/trading-view-chart.tsx` (that file is NOT changed).

### app/globals.css (changed)
- `.chart-layout-grid.chart-layout-count-4` is now
  `grid-template-columns: repeat(2, minmax(0, 1fr))` — a true 2x2 grid,
  as drawn. (It was grouped with 6/8/9 in a 3-column rule; those stay
  3-column.)
- New `.chart-pane-label` style, matching the existing
  `.chart-both-panel > header` look (30px bar, dark, bold).
- Pane heights unchanged and usable: 2-chart panes 360px high
  (min 260px), 4-chart panes 300px high (min 220px). At ≤1000px the
  4-chart grid stays 2 columns; at ≤600px it stacks to one column,
  as before.

## What did NOT change

- Timeframe selector behaviour, chart display mode setting (TradingView /
  Edge / both), Edge chart, AI Trade Analyst panel, Dec 1 alignment +
  zones fixes, decision logic, engine, routes. `components/trading-view-chart.tsx`
  untouched.
- Note: in 2/4-chart TradingView mode the panes have FIXED timeframes.
  The header timeframe buttons still set the timeframe for the 1-chart
  layout and for Edge / "both" modes, but they do not change the fixed
  panes — that is the requested behaviour (15m / 1h / 4h / 1D).

## Verification (on the copy, `npm ci --ignore-scripts`)

- `npm ci --ignore-scripts`: exit 0
- `npx tsc --noEmit`: exit 0
- `npm run build`: exit 0 — Compiled successfully, Generating static
  pages 14/14
- `npm run test:market-intelligence`: 54 pass, 1 fail. The 1 failure is
  pre-existing and unrelated: `scripts/market-intelligence/engine-contract.test.cjs`
  fails with ENOENT because the repo has no `.env.example` file. It failed
  identically (54 pass, 1 fail) on a pristine copy of the sent zip on
  2026-12-01, so this feature introduces no test regression.
- Diff sanity check (read, not run live): the TradingView branch renders
  `intervalMap[chartPaneTimeframe(index)]` — layout 2 gives "15" then "60",
  layout 4 gives "15", "60", "240", "D" in pane order; layout 1 gives the
  selected timeframe as before. The "both" mode TradingView panel and the
  Edge chart branch still use `chartTimeframes[index]`, unchanged.

## Honest limits

- The TradingView chart is a third-party iframe embed
  (`s.tradingview.com/widgetembed/`). No live visual check was possible
  from here — the 2x2 grid, pane labels and per-pane intervals were
  verified by typecheck, build and reading the diff only.
- If a pane shows the wrong interval live, check that the layout was saved
  (localStorage key `edge-terminal-chart-layout`) and that the TradingView
  embed loaded — the iframe URL carries the interval, so a wrong interval
  on screen would mean the embed ignored the parameter, not the app code.

## Still unconfirmed

- Portainer deploy of this feature and a live check of the 1 / 2 / 4
  layouts on the deployed app (2x2 grid with 15m top-left, 1h top-right,
  4h bottom-left, 1D bottom-right, each labelled).
