import type { Analysis } from "@/lib/types";

const BIAS_LABEL: Record<Analysis["bias"], string> = {
  strong_buy: "STRONG BUY",
  buy: "BUY",
  neutral: "NEUTRAL",
  sell: "SELL",
  strong_sell: "STRONG SELL",
};

function tone(bias: Analysis["bias"]): "buy" | "sell" | "neutral" {
  if (bias === "buy" || bias === "strong_buy") return "buy";
  if (bias === "sell" || bias === "strong_sell") return "sell";
  return "neutral";
}

function num(value: number | null, digits = 2): string {
  return value === null ? "—" : value.toFixed(digits);
}

export function AnalysisPanel({
  analysis,
  locked,
  digits,
}: {
  analysis: Analysis | null;
  locked: string[];
  digits: number;
}) {
  const signalsLocked = locked.includes("analysis.signals");
  const levelsLocked = locked.includes("analysis.levels");
  const indicatorsLocked = locked.includes("analysis.indicators");

  if (!analysis) {
    return (
      <div className="card">
        <div className="locked">
          <h3>Analysis is off</h3>
          <p>
            The administrator disabled the indicator features for this account, or your plan does
            not include them.
          </p>
        </div>
      </div>
    );
  }

  const { trend, momentum, volatility, levels, risk } = analysis;
  const kind = tone(analysis.bias);
  const pin = Math.min(100, Math.max(0, ((analysis.score + 1) / 2) * 100));

  return (
    <div className="card analysis">
      <div className="bias-head">
        <div>
          <div className="tiny">Analyser bias</div>
          <div className={`bias-title ${kind}`}>{BIAS_LABEL[analysis.bias]}</div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="tiny">Confidence</div>
          <div className="num" style={{ fontSize: 20, fontWeight: 600 }}>
            {analysis.confidence}%
          </div>
        </div>
      </div>

      <div>
        <div className="score-track">
          <span className="score-pin" style={{ left: `calc(${pin}% - 1.5px)` }} />
        </div>
        <div className="score-scale tiny">
          <span>STRONG SELL</span>
          <span className="num">score {analysis.score.toFixed(2)}</span>
          <span>STRONG BUY</span>
        </div>
      </div>

      <p className="summary">{analysis.summary}</p>

      {indicatorsLocked ? (
        <div className="locked">
          <h3>Indicators locked</h3>
          <p>This account does not have the indicator panel.</p>
        </div>
      ) : (
        <>
          <div className="section-title">
            <span>Indicators</span>
            <span>{analysis.timeframe}</span>
          </div>
          <div className="kv-grid">
            <div className="kv">
              <span>RSI (14)</span>
              <b>{num(momentum.rsi, 1)}</b>
            </div>
            <div className="kv">
              <span>ADX (14)</span>
              <b>{num(trend.adx, 1)}</b>
            </div>
            <div className="kv">
              <span>MACD hist</span>
              <b style={{ color: (momentum.macdHist ?? 0) >= 0 ? "var(--buy)" : "var(--sell)" }}>
                {num(momentum.macdHist, digits)}
              </b>
            </div>
            <div className="kv">
              <span>Stoch %K / %D</span>
              <b>
                {num(momentum.stochK, 1)} / {num(momentum.stochD, 1)}
              </b>
            </div>
            <div className="kv">
              <span>ATR (14)</span>
              <b>{num(volatility.atr, digits)}</b>
            </div>
            <div className="kv">
              <span>ATR % of price</span>
              <b>{volatility.atrPct === null ? "—" : `${volatility.atrPct.toFixed(2)}%`}</b>
            </div>
            <div className="kv">
              <span>Bollinger width</span>
              <b>{volatility.bbWidthPct === null ? "—" : `${volatility.bbWidthPct.toFixed(2)}%`}</b>
            </div>
            <div className="kv">
              <span>Volatility</span>
              <b style={{ textTransform: "capitalize" }}>{volatility.regime}</b>
            </div>
          </div>

          <div className="section-title">
            <span>Moving averages</span>
            <span style={{ textTransform: "capitalize" }}>{trend.label}</span>
          </div>
          <div className="kv-grid">
            <div className="kv">
              <span>EMA 20</span>
              <b>{num(trend.ema20, digits)}</b>
            </div>
            <div className="kv">
              <span>EMA 50</span>
              <b>{num(trend.ema50, digits)}</b>
            </div>
            <div className="kv">
              <span>EMA 200</span>
              <b>{num(trend.ema200, digits)}</b>
            </div>
            <div className="kv">
              <span>Bollinger mid</span>
              <b>{num(volatility.bbMiddle, digits)}</b>
            </div>
          </div>
        </>
      )}

      <div className="section-title">
        <span>Signal model</span>
        <span>{signalsLocked ? "locked" : "weighted"}</span>
      </div>

      {signalsLocked ? (
        <div className="locked">
          <h3>Signal engine is a Pro feature</h3>
          <p>The chart and the indicator panel still work on the free plan.</p>
        </div>
      ) : (
        <div>
          {analysis.signals.map((signal) => {
            const pct = Math.min(100, Math.abs(signal.contribution) / signal.weight * 100);
            const up = signal.contribution >= 0;
            return (
              <div className="signal" key={signal.name}>
                <div className="signal-top">
                  <span className="signal-name">{signal.name}</span>
                  <span className="signal-value">{signal.value}</span>
                </div>
                <div className="meter">
                  <i
                    style={{
                      width: `${pct}%`,
                      background: up ? "var(--buy)" : "var(--sell)",
                      opacity: 0.85,
                    }}
                  />
                </div>
                <div className="signal-note">{signal.note}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="section-title">
        <span>Structure</span>
        <span>{levelsLocked ? "locked" : "swings and pivots"}</span>
      </div>

      {levelsLocked ? (
        <div className="locked">
          <h3>Levels are locked</h3>
          <p>Support, resistance and pivots need the Pro plan or an admin grant.</p>
        </div>
      ) : (
        <>
          <div className="kv-grid">
            <div className="kv">
              <span>Resistance</span>
              <b style={{ color: "var(--sell)" }}>{num(levels.resistance, digits)}</b>
            </div>
            <div className="kv">
              <span>Support</span>
              <b style={{ color: "var(--buy)" }}>{num(levels.support, digits)}</b>
            </div>
            <div className="kv">
              <span>R1 / R2</span>
              <b>
                {num(levels.r1, digits)} / {num(levels.r2, digits)}
              </b>
            </div>
            <div className="kv">
              <span>S1 / S2</span>
              <b>
                {num(levels.s1, digits)} / {num(levels.s2, digits)}
              </b>
            </div>
          </div>

          <div className="section-title">
            <span>Risk template</span>
            <span style={{ textTransform: "capitalize" }}>{risk.direction} · 1:{risk.riskReward}</span>
          </div>
          <div className="risk-grid">
            <div className="risk-row">
              <span>Entry</span>
              <b>{num(risk.entry, digits)}</b>
            </div>
            <div className="risk-row">
              <span>Stop</span>
              <b style={{ color: "var(--sell)" }}>{num(risk.stop, digits)}</b>
            </div>
            <div className="risk-row">
              <span>Target 1</span>
              <b style={{ color: "var(--buy)" }}>{num(risk.target1, digits)}</b>
            </div>
            <div className="risk-row">
              <span>Target 2</span>
              <b style={{ color: "var(--buy)" }}>{num(risk.target2, digits)}</b>
            </div>
          </div>
          <p className="tiny" style={{ lineHeight: 1.5 }}>
            Levels come from an ATR based template (1.5× ATR stop, 2R and 3R targets). They are
            analysis output, not trading advice.
          </p>
        </>
      )}
    </div>
  );
}
