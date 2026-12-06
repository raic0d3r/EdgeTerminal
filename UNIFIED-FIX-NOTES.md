# Unified Decision fix — on top of the code you sent (HEAD 7f7116e)

Base: the `edge_work/` project from `EdgeTerminal-inprocess-market-fix.zip`
(HEAD 7f7116e, "Call market data handler in-process"). No GitHub check was
used — this was built from your zip only. Nothing was pushed.

Apply in the repo as:
- `unified-trading-decision.tsx` → `components/unified-trading-decision.tsx`
- `engine.ts` → `lib/market-intelligence/engine.ts`

## What was actually wrong in your screenshot

1. **MODULE ALIGNMENT 0/0 lied.** It said "0 directional disagreements" while
   the modules were 5 SELL vs 2 BUY (Technical SELL, HTF BUY, MTF SELL,
   COT SELL, Retail BUY, Macro SELL, Unified bias SELL). The code measured
   agreement against `forecast.action` only, and when the setup is WAIT that
   forced agreement and opposition to 0.
2. **Demand and supply zones overlapped.** Demand 3,597.21–3,606.13 and supply
   3,605.91–3,613.64 overlap by $0.22 — price sat inside both at once. The
   engine only deduped zones of the *same* type, never demand vs supply.
3. **Retail "16%" in the screenshot is NOT in the code you sent.** The sent
   code says retail 15% everywhere (inputs, methodology string, contribution
   +15). The 16% on screen came from the live app running an older build.
   No code change needed for this one — redeploying 7f7116e already carries
   15%. If you still see 16% after redeploy, the live app is stale.

## What changed (2 files, decision logic untouched)

`components/unified-trading-decision.tsx`:
- Agreement/opposition are now measured against `alignmentBase`: the
  selected-timeframe direction when there is one, otherwise the weighted-bias
  direction. When the setup is WAIT and the weighted bias is SELL, your
  screenshot would now read **5 / 7, "2 directional disagreements vs SELL
  bias"** instead of 0/0.
- The header label names the direction it is measured against.
- The final BUY/SELL/WAIT decision, the confirmation checks, the risk plan
  and the conflicts list are unchanged.

`lib/market-intelligence/engine.ts`:
- Zones are collected as candidates first, sorted nearest-first, then kept
  only if they do not overlap an already-kept zone of either type. The
  nearest zone wins; a farther overlapping zone is dropped. Per-type cap
  (3) and same-type dedupe (0.15%) are unchanged. Zones still sort nearest
  first, so `zones[0]` and the "nearest zone" evidence are unchanged.

## What is fine and was NOT changed

- The 15/100 bias math: -40 (technical) -20 (COT) +15 (retail) -25 (macro)
  = -70, which is 15/100. Correct.
- Latest candle 7:15 PM at 7:31 PM is not stale — for 15m, the 19:15 candle
  is the last completed one.
- Order Flow UNAVAILABLE is by design — no verified aggressor feed.
- Historical validation 10.5% (2 wins, 17 losses), walk-forward 0% wins,
  -0.52R is the engine honestly reporting that this pattern has not worked.
  That is a signal-quality problem, not a display bug, and this fix does not
  touch it. The WAIT decision was correct on 10/100 confirmation.

## Verification (workspace copy of your zip, `npm ci --ignore-scripts`)

- `npm ci --ignore-scripts`: exit 0 (175 packages)
- `npx tsc --noEmit`: exit 0
- `npm run build`: exit 0, 14/14 pages (Compiled successfully, Generating static pages 14/14)
- `npm run test:market-intelligence`: 54 pass, 1 fail. The 1 failure is
  pre-existing and unrelated to this fix: `engine-contract.test.cjs:133`
  fails with ENOENT because the repo has no `.env.example` file. The same
  test fails identically (54 pass, 1 fail) on a pristine copy of your zip
  without my changes, so this fix introduces no test regression.
- Diff vs the code you sent: 2 files only — `components/unified-trading-decision.tsx` and `lib/market-intelligence/engine.ts`.

## Still unconfirmed

- Live visual check after Portainer redeploy — the alignment header and the
  zones on the next WAIT screen.
- Portainer deploy status for this fix.
