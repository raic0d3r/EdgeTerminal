/**
 * Vela storage adapter: the chart's saved state (drawings, view, indicators) lives in
 * our database per user, so it follows the account to another device.
 *
 * The chart writes its state once while it boots, before the saved document has been
 * applied. Saving that write would wipe the stored drawings, so writes are ignored until
 * the user touches the chart (a click, a key or a scroll) — the first real change then
 * carries the restored state.
 */
type VelaStorage = {
  get: (key: string) => Promise<string | null>;
  set: (key: string, value: string) => void;
  remove: (key: string) => void;
};

/** Older saves carry values the app no longer uses; fix them before Vela restores them. */
function upgradeDocument(raw: string): string {
  try {
    const doc = JSON.parse(raw) as {
      charts?: {
        bars?: number;
        priceStyle?: string;
        indicators?: { natives?: string[] };
        rendererConfig?: { series?: { style?: string } };
      }[];
    };
    for (const cell of doc.charts ?? []) {
      // The old default history was 320 bars: a deeper default now, unless the trader
      // chose a smaller number themselves.
      if (typeof cell.bars === "number" && cell.bars < 600) cell.bars = 1500;
      // Footprint moved from an indicator to a chart style.
      if (cell.priceStyle === "footprint") cell.priceStyle = "candles";
      if (cell.rendererConfig?.series?.style === "footprint") cell.rendererConfig.series.style = "candles";
      const natives = cell.indicators?.natives;
      if (natives) cell.indicators!.natives = natives.filter((type) => type !== "footprint");
    }
    return JSON.stringify(doc);
  } catch {
    return raw;
  }
}

export function createChartStorage(onRestore?: (market: { symbol?: string; timeframe?: string }) => void): VelaStorage {
  let timer: ReturnType<typeof setTimeout> | null = null;
  let pending: string | null = null;
  let restored = false;
  let armed = false;
  let pendingArm = false;

  const put = async (document: string) => {
    try {
      await fetch("/api/chart/state", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document }),
        keepalive: true,
      });
    } catch {
      /* the next change writes the full state again */
    }
  };

  const flush = () => {
    if (timer) {
      clearTimeout(timer);
      timer = null;
    }
    if (!armed || pending === null) return;
    const document = pending;
    pending = null;
    void put(document);
  };

  if (typeof window !== "undefined") {
    const arm = () => {
      pendingArm = true;
      if (restored) armed = true;

    };
    window.addEventListener("pointerdown", arm, true);
    window.addEventListener("keydown", arm, true);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", () => {
      if (document.visibilityState === "hidden") flush();
    });
  }

  return {
    async get() {
      try {
        const res = await fetch("/api/chart/state", { cache: "no-store" });
        if (!res.ok) return null;
        const payload = (await res.json()) as { document?: string | null };
        if (!payload.document) return null;
        const parsed = JSON.parse(payload.document) as {
          charts?: { symbol?: string; timeframe?: string }[];
        };
        const cell = parsed?.charts?.[0];
        if (cell) onRestore?.({ symbol: cell.symbol, timeframe: cell.timeframe });
        return upgradeDocument(payload.document);
      } catch {
        return null;
      } finally {
        restored = true;
        // A click that landed before the saved document is a real user change too.
        if (pendingArm) armed = true;

      }
    },
        set(_key, value) {
      if (!armed) return;
      pending = value;
      if (timer) clearTimeout(timer);
      timer = setTimeout(() => {
        timer = null;
        flush();
      }, 700);
    },
    remove() {
      pending = null;
      if (timer) clearTimeout(timer);
      timer = null;
    },
  };
}
