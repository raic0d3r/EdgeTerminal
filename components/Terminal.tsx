"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnalysisPanel } from "@/components/AnalysisPanel";
import { BookDepthMap } from "@/components/BookDepthMap";
import { CorrelationHeatmap } from "@/components/CorrelationHeatmap";
import { CotSentiment } from "@/components/CotSentiment";
import { TradeJournal } from "@/components/TradeJournal";
import { FeatureLock } from "@/components/FeatureLock";
import { LiquidityHeatmap } from "@/components/LiquidityHeatmap";
import { MasterScorecard } from "@/components/MasterScorecard";
import { PinePanel } from "@/components/PinePanel";
import { VolumeProfile } from "@/components/VolumeProfile";
import { SessionClocks } from "@/components/SessionClocks";
import { VelaChart, type VelaChartHandle } from "@/components/VelaChart";
import type { Entitlements } from "@/lib/features";
import { publishMarket, registerTimeframeSelector } from "@/lib/market-bridge";
import { TIMEFRAMES } from "@/lib/symbols";
import type { MarketResponse, SavedPineScript, SymbolInfo, Timeframe } from "@/lib/types";

export function Terminal({
  symbols,
  initialSymbol,
  initialWatchlist,
  initialScripts,
  entitlements,
}: {
  symbols: SymbolInfo[];
  initialSymbol: string;
  initialWatchlist: string[];
  initialScripts: SavedPineScript[];
  entitlements: Entitlements;
}) {
  const [symbolId, setSymbolId] = useState(initialSymbol);
  const [timeframe, setTimeframe] = useState<Timeframe>("H1");
  const [data, setData] = useState<MarketResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [watchlist, setWatchlist] = useState(initialWatchlist);
  const [lastUpdate, setLastUpdate] = useState<string>("");
  const [addTarget, setAddTarget] = useState("");
  const [chart, setChart] = useState<VelaChartHandle | null>(null);
  const [pineScripts, setPineScripts] = useState<SavedPineScript[]>(initialScripts);
  const requestId = useRef(0);

  const can = useCallback(
    (key: string) => entitlements.features[key]?.allowed ?? false,
    [entitlements],
  );

  const load = useCallback(
    async (silent = false) => {
      const id = ++requestId.current;
      if (!silent) setLoading(true);
      try {
        const res = await fetch(
          `/api/market/candles?symbol=${encodeURIComponent(symbolId)}&timeframe=${timeframe}&count=1500`,
          { cache: "no-store" },
        );
        const payload = (await res.json()) as MarketResponse & { error?: string };
        if (id !== requestId.current) return;
        if (!res.ok) {
          setError(payload.error ?? "Could not load this market.");
          setData(null);
        } else {
          setData(payload);
          setError(null);
          setLastUpdate(new Date().toLocaleTimeString("en-GB"));
        }
      } catch {
        if (id === requestId.current) setError("Network error. Could not load candles.");
      } finally {
        if (id === requestId.current) setLoading(false);
      }
    },
    [symbolId, timeframe],
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!autoRefresh) return;
    const timer = setInterval(() => void load(true), 20000);
    return () => clearInterval(timer);
  }, [autoRefresh, load]);

  const symbol = useMemo(
    () => symbols.find((s) => s.id === symbolId) ?? symbols[0],
    [symbols, symbolId],
  );

  const digits = data?.symbol.digits ?? symbol.digits;
  const last = data?.candles[data.candles.length - 1];
  const price = data?.analysis?.price ?? last?.close ?? null;
  const changePct =
    data?.analysis?.changePct ??
    (data && data.candles.length > 1
      ? ((last!.close - data.candles[data.candles.length - 2].close) /
          data.candles[data.candles.length - 2].close) *
        100
      : 0);

  const inWatchlist = watchlist.includes(symbolId);

  // The news strip lives above the page header; it reads the chart market here.
  useEffect(() => {
    publishMarket({ symbol: symbolId, timeframe, price, changePct, digits });
  }, [symbolId, timeframe, price, changePct, digits]);

  // Timeframe chips in the strip drive the chart.
  useEffect(() => {
    registerTimeframeSelector((next) => {
      setTimeframe(next);
      chart?.setMarket(symbolId, next);
    });
    return () => registerTimeframeSelector(null);
  }, [chart, symbolId]);

  async function toggleWatchlist() {
    if (!can("watchlist")) return;
    const method = inWatchlist ? "DELETE" : "POST";
    const res = await fetch(
      method === "POST" ? "/api/watchlist" : `/api/watchlist?symbol=${symbolId}`,
      method === "POST"
        ? { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ symbol: symbolId }) }
        : { method },
    );
    if (res.ok) {
      const payload = (await res.json()) as { symbols: string[] };
      setWatchlist(payload.symbols);
    }
  }

  async function addWatchlistSymbol() {
    if (!addTarget) return;
    const res = await fetch("/api/watchlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ symbol: addTarget }),
    });
    if (res.ok) {
      const payload = (await res.json()) as { symbols: string[] };
      setWatchlist(payload.symbols);
      setAddTarget("");
    }
  }

  async function removeWatchlistSymbol(id: string) {
    const res = await fetch(`/api/watchlist?symbol=${id}`, { method: "DELETE" });
    if (res.ok) {
      const payload = (await res.json()) as { symbols: string[] };
      setWatchlist(payload.symbols);
    }
  }

  const chartEnabled = can("chart.live");
  // Both market-structure modules have their own admin switch and tier.
  const volumeProfileFeature = entitlements.features["analysis.volume_profile"];
  const heatmapFeature = entitlements.features["analysis.liquidity_heatmap"];
  const bookDepthFeature = entitlements.features["analysis.book_depth"];
  const scorecardFeature = entitlements.features["analysis.scorecard"];
  const cotFeature = entitlements.features["analysis.cot"];
  const correlationFeature = entitlements.features["analysis.correlation"];
  const journalFeature = entitlements.features["analysis.journal"];
  const allowedTimeframes = TIMEFRAMES.filter((tf) => !tf.pro || can("chart.timeframes.pro")).map(
    (tf) => tf.id,
  );

  return (
    <>
      <SessionClocks />

      <div className="terminal-bar">
        <span className={`badge ${data?.source === "ctrader" ? "live" : "neutral"}`}>
          {data?.source === "ctrader" ? "CTRADER LIVE" : "DEMO DATA"}
        </span>

        <span className="row" style={{ gap: 6 }}>
          <span className="tiny">{symbol.display}</span>
          <span className="badge neutral">{timeframe}</span>
        </span>

        <button
          className="btn sm ghost"
          onClick={() => void load()}
          disabled={loading}
          title="Reload candles"
        >
          {loading ? <span className="spin" /> : "Refresh"}
        </button>

        <button
          className={`btn sm ${autoRefresh ? "primary" : ""}`}
          onClick={() => setAutoRefresh((v) => !v)}
          title="Reload every 20 seconds"
        >
          {autoRefresh ? "Live" : "Paused"}
        </button>

        {can("export.csv") ? (
          <a className="btn sm ghost" href={`/api/export?symbol=${symbolId}&timeframe=${timeframe}`}>
            CSV
          </a>
        ) : (
          <span className="badge pro">CSV · PRO</span>
        )}
      </div>

      {error && <div className="form-error">{error}</div>}
      {data?.notice && <div className="notice">{data.notice}</div>}

      <div className="workspace">
        <section className="card chart-card">
          <div className="chart-head">
            <div className="row">
              <strong style={{ fontSize: 13 }}>{symbol.display}</strong>
              <span className="badge neutral">{timeframe}</span>
              <span className="tiny">{data?.candles.length ?? 0} bars</span>
              {lastUpdate && <span className="tiny">updated {lastUpdate}</span>}
            </div>
            <div className="row">
              <button
                className={`btn sm ${inWatchlist ? "primary" : "ghost"}`}
                onClick={() => void toggleWatchlist()}
                disabled={!can("watchlist")}
                title={can("watchlist") ? "Add or remove from the watchlist" : "Watchlist locked"}
              >
                {inWatchlist ? "★ Watching" : "☆ Watch"}
              </button>
            </div>
          </div>

          {chartEnabled ? (
            <VelaChart
              symbol={symbol.id}
              timeframe={timeframe}
              timeframes={allowedTimeframes}
              scripts={pineScripts}
              onReady={setChart}
              onMarketChange={(nextSymbol, nextTimeframe) => {
                setError(null);
                setSymbolId(nextSymbol.toUpperCase());
                setTimeframe(nextTimeframe);
              }}
            />
          ) : (
            <div className="chart-box">
              <div className="chart-empty">
                The chart is disabled for your account. Ask the administrator for access.
              </div>
            </div>
          )}

          <PinePanel
            chart={chart}
            resetKey={`${symbolId}:${timeframe}`}
            scripts={pineScripts}
            onScriptsChange={setPineScripts}
          />
        </section>

        <div className="side-col">
          <AnalysisPanel
            analysis={data?.analysis ?? null}
            locked={data?.locked ?? ["analysis.indicators", "analysis.signals", "analysis.levels"]}
            digits={digits}
          />

          <div className="card">
            <div className="card-head">
              <span className="card-title">Watchlist</span>
              {!can("watchlist") && <span className="badge pro">PRO</span>}
            </div>
            <div className="watchlist">
              {watchlist.length === 0 && <div className="empty">No saved symbols yet.</div>}
              {watchlist.map((id) => {
                const item = symbols.find((s) => s.id === id);
                if (!item) return null;
                return (
                  <div
                    key={id}
                    className={`watch-item${id === symbolId ? " active" : ""}`}
                    onClick={() => {
                      setSymbolId(id);
                      chart?.setMarket(id, timeframe);
                    }}
                  >
                    <span>{item.display}</span>
                    <span className="row" style={{ gap: 6 }}>
                      <span className="tiny">{item.category}</span>
                      <button
                        className="icon-btn"
                        title="Remove"
                        onClick={(event) => {
                          event.stopPropagation();
                          void removeWatchlistSymbol(id);
                        }}
                      >
                        ×
                      </button>
                    </span>
                  </div>
                );
              })}
            </div>
            {can("watchlist") && (
              <div className="row" style={{ marginTop: 10 }}>
                <select
                  className="select sm"
                  value={addTarget}
                  onChange={(event) => setAddTarget(event.target.value)}
                  aria-label="Add symbol"
                >
                  <option value="">Add symbol…</option>
                  {symbols
                    .filter((s) => !watchlist.includes(s.id))
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.display}
                      </option>
                    ))}
                </select>
                <button className="btn sm" onClick={() => void addWatchlistSymbol()} disabled={!addTarget}>
                  Add
                </button>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-head">
              <span className="card-title">Your access</span>
              <span className={`badge ${entitlements.plan === "pro" ? "pro" : "free"}`}>
                {entitlements.plan.toUpperCase()}
              </span>
            </div>
            <div className="stack" style={{ gap: 6 }}>
              {Object.values(entitlements.features).map((feature) => (
                <div className="row between" key={feature.key} style={{ gap: 8 }}>
                  <span className="small" style={{ color: feature.allowed ? "var(--text)" : "var(--muted-2)" }}>
                    {feature.name}
                  </span>
                  <span className={`badge ${feature.allowed ? "buy" : feature.tier === "pro" ? "pro" : "neutral"}`}>
                    {feature.allowed ? "ON" : feature.tier === "pro" ? "PRO" : "OFF"}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {volumeProfileFeature?.allowed ? (
        <VolumeProfile
          candles={data?.candles ?? []}
          digits={digits}
          symbol={symbolId}
          timeframe={timeframe}
          source={data?.source ?? "demo"}
          refreshing={loading}
          onRefresh={() => void load()}
        />
      ) : (
        <FeatureLock
          title="Volume Profile & Footprint Analysis"
          tier={volumeProfileFeature?.tier ?? "pro"}
          disabled={volumeProfileFeature ? !volumeProfileFeature.globallyEnabled : false}
        />
      )}

      {heatmapFeature?.allowed ? (
        <LiquidityHeatmap
          candles={data?.candles ?? []}
          digits={digits}
          symbol={symbolId}
          timeframe={timeframe}
          source={data?.source ?? "demo"}
          updatedAt={lastUpdate}
          refreshing={loading}
          onRefresh={() => void load()}
        />
      ) : (
        <FeatureLock
          title="Institutional Liquidity Heatmap"
          tier={heatmapFeature?.tier ?? "pro"}
          disabled={heatmapFeature ? !heatmapFeature.globallyEnabled : false}
        />
      )}

      {bookDepthFeature?.allowed ? (
        <BookDepthMap
          candles={data?.candles ?? []}
          digits={digits}
          symbol={symbolId}
          timeframe={timeframe}
          source={data?.source ?? "demo"}
          refreshing={loading}
          onRefresh={() => void load()}
        />
      ) : (
        <FeatureLock
          title="Institutional Liquidity & Book Depth Map"
          tier={bookDepthFeature?.tier ?? "pro"}
          disabled={bookDepthFeature ? !bookDepthFeature.globallyEnabled : false}
        />
      )}

      {scorecardFeature?.allowed ? (
        <MasterScorecard
          analysis={data?.analysis ?? null}
          candles={data?.candles ?? []}
          digits={digits}
          symbol={symbolId}
          timeframe={timeframe}
          refreshing={loading}
          onRefresh={() => void load()}
        />
      ) : (
        <FeatureLock
          title="Master Scorecard & Key Levels"
          tier={scorecardFeature?.tier ?? "pro"}
          disabled={scorecardFeature ? !scorecardFeature.globallyEnabled : false}
        />
      )}

      {cotFeature?.allowed ? (
        <CotSentiment symbol={symbolId} />
      ) : (
        <FeatureLock
          title="COT Institutional Sentiment"
          tier={cotFeature?.tier ?? "pro"}
          disabled={cotFeature ? !cotFeature.globallyEnabled : false}
        />
      )}

      {correlationFeature?.allowed ? (
        <CorrelationHeatmap />
      ) : (
        <FeatureLock
          title="Intermarket Correlation Heatmap"
          tier={correlationFeature?.tier ?? "pro"}
          disabled={correlationFeature ? !correlationFeature.globallyEnabled : false}
        />
      )}

      {journalFeature?.allowed ? (
        <TradeJournal symbols={symbols} symbol={symbolId} digits={digits} price={price} />
      ) : (
        <FeatureLock
          title="Trade Journal & Analytics"
          tier={journalFeature?.tier ?? "pro"}
          disabled={journalFeature ? !journalFeature.globallyEnabled : false}
        />
      )}
    </>
  );
}
