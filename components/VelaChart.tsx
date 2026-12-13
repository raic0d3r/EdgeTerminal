"use client";

import { useEffect, useRef } from "react";
import {
  createCtraderProvider,
  fromVelaSymbol,
  toTimeframe,
  VELA_TIMEFRAMES,
} from "@/lib/vela/provider";
import { toManifestEntries } from "@/lib/pine-scripts";
import { createChartStorage } from "@/lib/vela/storage";
import type { SavedPineScript, Timeframe } from "@/lib/types";

export type VelaChartHandle = {
  /** Add a Pine Script indicator on top of the chart. */
  addIndicator: (source: string) => { remove: () => void; on: (event: string, cb: (payload: unknown) => void) => void };
  /** Switch the market from our own controls. */
  setMarket: (symbol: string, timeframe: Timeframe) => void;
  removeIndicator: (handle: unknown) => void;
  /** Replace the Pine scripts that the chart's Indicators dialog lists. */
  syncScripts: (scripts: SavedPineScript[]) => void;
};

export function VelaChart({
  symbol,
  timeframe,
  timeframes,
  scripts,
  onMarketChange,
  onReady,
}: {
  symbol: string;
  timeframe: Timeframe;
  timeframes: Timeframe[];
  scripts: SavedPineScript[];
  onMarketChange?: (symbol: string, timeframe: Timeframe) => void;
  onReady?: (handle: VelaChartHandle | null) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const workspaceRef = useRef<any>(null);
  const readyRef = useRef(false);
  const scriptsRef = useRef<SavedPineScript[]>(scripts);
  const syncRef = useRef<((list: SavedPineScript[]) => void) | null>(null);
  const marketChangeRef = useRef(onMarketChange);
  marketChangeRef.current = onMarketChange;

  // The chart follows the page theme: the sun / moon switch sends `et:theme`.
  useEffect(() => {
    const apply = (theme: string) => {
      try {
        workspaceRef.current?.setTheme?.(theme === "light" ? "light" : "dark");
      } catch {
        /* the workspace may not be ready */
      }
    };
    const listener = (event: Event) => apply(String((event as CustomEvent).detail ?? "dark"));
    window.addEventListener("et:theme", listener);
    apply(document.documentElement.dataset.theme ?? "dark");
    return () => window.removeEventListener("et:theme", listener);
  }, []);

  // The scripts live in the workspace manifest, so a new one shows up in the
  // chart's Indicators dialog without a rebuild.
  useEffect(() => {
    scriptsRef.current = scripts;
    syncRef.current?.(scripts);
  }, [scripts]);

  useEffect(() => {
    let cancelled = false;
    const container = containerRef.current;
    if (!container) return;

    (async () => {
      const [{ VelaWorkspace }, { PineEngine }, { registerDepthPanel }, { registerFootprint }, { registerReplayControl }] =
        await Promise.all([
          import("@luxalgo/vela/workspace"),
          import("@luxalgo/vela-pinets"),
          import("@/lib/vela/depth-panel"),
          import("@/lib/vela/footprint"),
          import("@/lib/vela/replay"),
      ]);
      if (cancelled || !container) return;
      registerDepthPanel();
      registerFootprint();
      registerReplayControl();

      const initialScripts = scriptsRef.current;
      // The chart state (drawings, view, indicators) is stored per account, so a
      // drawing made on another device comes back here.
      const storage = createChartStorage((market) => {
        if (!market.symbol) return;
        const nextTf = market.timeframe ? toTimeframe(market.timeframe) : null;
        if (nextTf) marketChangeRef.current?.(fromVelaSymbol(market.symbol), nextTf);
      });
      const ws = new VelaWorkspace(container, {
        // A chart grid: the layout picker shows next to the style menu, so the trader can
        // put 1 to 16 charts on screen, each on its own timeframe. Starts on one chart.
        layout: "1",
        symbol,
        timeframe: VELA_TIMEFRAMES[timeframe],
        // History the chart loads at start; picking more history leftwards asks the
        // provider for another page. The API caps this at 2000.
        bars: 1500,
        providers: { ctrader: () => createCtraderProvider() },
        engines: { pine: () => new PineEngine() },
        timeframes: timeframes.map((tf) => VELA_TIMEFRAMES[tf]),
        indicators: toManifestEntries(initialScripts),
        theme: "dark",
        persist: true,
        storage,
        drawings: true,
      });

      workspaceRef.current = ws;
      if (document.documentElement.dataset.theme === "light") {
        try {
          ws.setTheme?.("light");
        } catch {
          /* keep the dark default */
        }
      }

      // setManifest is the workspace's own seam: it feeds libraryRows(), which is
      // what the Indicators picker reads when it opens.
      const syncScripts = (list: SavedPineScript[]) => {
        const cell = ws.active ?? ws.chart;
        if (typeof cell?.setManifest !== "function") return;
        cell.setManifest(toManifestEntries(list), false);
      };
      syncRef.current = syncScripts;
      syncScripts(scriptsRef.current);

      ws.chart?.on?.("market:changed", (payload: { symbol?: string; timeframe?: string }) => {
        const nextTf = payload.timeframe ? toTimeframe(payload.timeframe) : null;
        if (payload.symbol && nextTf) onMarketChange?.(fromVelaSymbol(payload.symbol), nextTf);
      });

      readyRef.current = true;
      const chart = ws.chart;
      // Dev only: lets a browser check read the loaded history and the replay state.
      if (process.env.NODE_ENV !== "production") {
        const dev = window as unknown as { __etChart?: unknown; __etWs?: unknown };
        dev.__etChart = chart;
        dev.__etWs = ws;
      }
      // The footprint is a chart style: the user picks it in the style menu, next to
      // Candles, Bars and Line. Nothing is added here.
      onReady?.({
        addIndicator: (source: string) => chart.addIndicator(source),
        setMarket: (nextSymbol: string, nextTf: Timeframe) => {
          // In a chart grid the clicked cell is the one to change, not always the first.
          try {
            const cell = ws.active;
            cell.setTimeframe(VELA_TIMEFRAMES[nextTf]);
            cell.setSymbol(nextSymbol);
          } catch {
            void ws.chart?.setMarket({ symbol: nextSymbol, timeframe: VELA_TIMEFRAMES[nextTf] });
          }
        },
        removeIndicator: (handle: unknown) => {
          (handle as { remove?: () => void })?.remove?.();
        },
        syncScripts,
      });
    })();

    return () => {
      cancelled = true;
      readyRef.current = false;
      syncRef.current = null;
      onReady?.(null);
      try {
        workspaceRef.current?.destroy?.();
      } catch {
        /* the workspace may already be gone */
      }
      workspaceRef.current = null;
    };
    // The workspace is built once; later market changes go through setMarket.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return <div className="vela-box" ref={containerRef} />;
}
