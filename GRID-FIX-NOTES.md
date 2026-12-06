# Multi-chart grid fix — 2x2 for 4 charts

## Base
Built from the live repo HEAD as the user asked me to check it:
`ddb5f99 "Expand chart layouts and remove AI analyst panel"` (main).
Parent commits: `9a00a3c` (revert of f1c3438), `caa6ca8` (multi-chart layouts),
`f1c3438`, `7f7116e`. Nothing pushed.

## What the user reported
Live screenshot (edgeterminal.run.place): 4-chart layout shows 3 charts on
the top row and 1 below. It should be 2 up, 2 down.

## Cause (checked in the repo)
`app/globals.css` line 1671 grouped count-4 with the 6/8/9-chart grids:
`.chart-layout-grid.chart-layout-count-4, .chart-layout-count-6, .chart-layout-count-8, .chart-layout-count-9 { grid-template-columns: repeat(3, minmax(0,1fr)) }`
Three columns, so 4 panes land 3 + 1. The earlier 2x2 fix from the
multi-chart zip did not survive commit ddb5f99, which restored the 1-16
layout picker and the old shared rule.

## What changed (1 file)
`app/globals.css` — count-4 split out of the shared rule into its own
2-column rule:
`.chart-layout-grid.chart-layout-count-4 { grid-template-columns: repeat(2, minmax(0,1fr)) }`
6/8/9 stay on 3 columns; 12/16 stay on 4 columns. Pane heights unchanged
(300px / min 220px). Small-screen rules unchanged: <=1000px already puts
count-4 at 2 columns, <=600px at 1 column. No page.tsx change — the grid
class `chart-layout-count-4` was already rendered; only the CSS was wrong.

## Verification (on a copy of HEAD ddb5f99, ~/workspace/et-live-check)
- `npm ci --ignore-scripts`: exit 0
- `npx tsc --noEmit`: exit 0
- `npm run build`: exit 0 (14/14 pages)
Note: two earlier verification runs failed for an environment reason, not
the code — the VM's /tmp was 100% full (512M tmpfs), so npm wrote a 0-byte
typescript/package.json and the typecheck could not start. Cleared old
scratch clones from /tmp and re-ran on the home disk: green.

## Honest limits
- CSS-only change, so the build proves nothing else broke; the 2x2 layout
  itself was verified by reading the rule, not by a rendered screenshot.
  TradingView panes are third-party iframes — no live visual check from here.
- The per-pane timeframes in the screenshot (15m / 1h / 4h / D) come from
  the TradingView widget's own toolbar inside each pane, not from the app
  code — this fix only changes the grid, not which timeframe each pane shows.

## Still unconfirmed
- Portainer deploy of this fix and a live check that 4 charts now sit 2 up,
  2 down.
- The Unified Decision panel in his screenshot shows MODULE ALIGNMENT 0/0
  again — expected: f1c3438 was reverted (commit 9a00a3c), so the alignment
  fix is no longer in the live build.

## Apply
Replace `app/globals.css` with the file in this zip, commit, push,
Pull + redeploy in Portainer.
