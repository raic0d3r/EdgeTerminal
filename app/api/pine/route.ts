import { NextResponse, type NextRequest } from "next/server";
import { PineTS } from "pinets";
import { getCurrentUser } from "@/lib/auth";
import { can, getEntitlements } from "@/lib/features";
import { loadMarket } from "@/lib/market";
import { getSymbol, isTimeframe, timeframeMinutes } from "@/lib/symbols";
import type { PinePlot } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const DEFAULT_BARS = 500;
const PALETTE = ["#38bdf8", "#f59e0b", "#a78bfa", "#22c55e", "#f43f5e", "#2dd4bf"];

type PlotEntry = {
  data?: { time?: number; value?: number | null; options?: { color?: string } }[];
};

function hexColor(value: string | undefined, index: number): string {
  return value && /^#[0-9a-f]{3,8}$/i.test(value) ? value : PALETTE[index % PALETTE.length];
}

/** Runs a Pine Script indicator over our cTrader candles and returns its plots. */
export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to run a script." }, { status: 401 });

  let body: { symbol?: string; timeframe?: string; source?: string; count?: number };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Send JSON with a source field." }, { status: 400 });
  }

  const symbol = getSymbol(body.symbol ?? "");
  const timeframe = body.timeframe ?? "H1";
  const source = (body.source ?? "").trim();

  if (!symbol) return NextResponse.json({ error: "Unknown symbol." }, { status: 400 });
  if (!isTimeframe(timeframe)) return NextResponse.json({ error: "Unknown timeframe." }, { status: 400 });
  if (!source) return NextResponse.json({ error: "The script is empty." }, { status: 400 });
  if (!/\bindicator\s*\(/.test(source)) {
    return NextResponse.json(
      { error: "Add an indicator(\"...\") line. Strategy scripts are not supported here." },
      { status: 400 },
    );
  }

  const entitlements = getEntitlements(user);
  if (!can(entitlements, "chart.live")) {
    return NextResponse.json({ error: "The chart is disabled for your account." }, { status: 403 });
  }

  try {
    const count = Math.min(600, Math.max(80, Number(body.count ?? DEFAULT_BARS) || DEFAULT_BARS));
    const market = await loadMarket({
      symbol,
      timeframe,
      count,
      includeIndicators: false,
      includeSignals: false,
      includeLevels: false,
    });

    if (!market.candles.length) {
      return NextResponse.json({ error: "No candles to run the script on." }, { status: 502 });
    }

    const step = timeframeMinutes(timeframe) * 60_000;
    const bars = market.candles.map((candle) => {
      const openTime = candle.time * 1000;
      return {
        open: candle.open,
        high: candle.high,
        low: candle.low,
        close: candle.close,
        volume: candle.volume,
        openTime,
        closeTime: openTime + step - 1,
      };
    });

    const pine = new PineTS(bars);
    const context = await pine.run(source);

    const plots: PinePlot[] = Object.entries(context.plots as Record<string, PlotEntry>)
      .filter(([title]) => !title.startsWith("__"))
      .map(([title, entry], index) => {
        const rows = entry.data ?? [];
        const points = rows
          .filter((row) => typeof row.value === "number" && Number.isFinite(row.value) && typeof row.time === "number")
          .map((row) => ({ time: row.time as number, value: row.value as number }));
        return {
          title,
          color: hexColor(rows.find((row) => row.options?.color)?.options?.color, index),
          points,
        };
      })
      .filter((plot) => plot.points.length > 0);

    if (!plots.length) {
      return NextResponse.json(
        { error: "The script ran but returned no plot(). Add at least one plot() call." },
        { status: 400 },
      );
    }

    return NextResponse.json({
      ok: true,
      bars: market.candles.length,
      source: market.source,
      plots,
    });
  } catch (error) {
    const message = (error as Error).message || "The script failed.";
    return NextResponse.json({ error: message.slice(0, 400) }, { status: 400 });
  }
}
