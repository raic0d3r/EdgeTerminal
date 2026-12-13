import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, getEntitlements } from "@/lib/features";
import { ctraderApp } from "@/lib/ctrader/client";
import { demoCandles } from "@/lib/market/demo";
import {
  DEFAULT_ROW_TICKS,
  demoTicks,
  footprintFromTicks,
  ticksFromCtrader,
  type FootprintPayload,
} from "@/lib/market/footprint";
import { loadTicks } from "@/lib/market/ticks";
import { TIMEFRAMES, getSymbol, isTimeframe, timeframeMinutes } from "@/lib/symbols";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** The longest tick window one request may ask for. cTrader serves one week per call. */
const MAX_SPAN_MINUTES = 14 * 24 * 60;

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to load the footprint." }, { status: 401 });

  const params = request.nextUrl.searchParams;
  const symbol = getSymbol(params.get("symbol") ?? "");
  const timeframe = params.get("timeframe") ?? "H1";
  if (!symbol) return NextResponse.json({ error: "Unknown symbol." }, { status: 400 });
  if (!isTimeframe(timeframe)) return NextResponse.json({ error: "Unknown timeframe." }, { status: 400 });

  const entitlements = getEntitlements(user);
  if (!can(entitlements, "chart.live")) {
    return NextResponse.json({ error: "The chart is disabled for your account." }, { status: 403 });
  }
  const meta = TIMEFRAMES.find((t) => t.id === timeframe)!;
  if (meta.pro && !can(entitlements, "chart.timeframes.pro")) {
    return NextResponse.json(
      { error: "This timeframe needs the Pro plan or a grant from the administrator." },
      { status: 403 },
    );
  }

  const count = Math.min(300, Math.max(20, Number(params.get("count") ?? 200)));
  const rowTicks = Math.min(50, Math.max(1, Math.round(Number(params.get("row") ?? DEFAULT_ROW_TICKS))));
  const rowSize = rowTicks * 10 ** -symbol.digits;

  const stepSeconds = timeframeMinutes(timeframe) * 60;
  const spanMinutes = Math.min(count * (stepSeconds / 60), MAX_SPAN_MINUTES);
  const toSeconds = Math.floor(Date.now() / 1000 / stepSeconds) * stepSeconds;
  const fromSeconds = toSeconds - Math.min(spanMinutes * 60, count * stepSeconds);

  const base = {
    symbol: symbol.id,
    timeframe,
    digits: symbol.digits,
    rowTicks,
    from: fromSeconds,
    to: toSeconds,
  } satisfies Omit<FootprintPayload, "source" | "bars" | "notice">;

  const demo = (notice: string): FootprintPayload => {
    const candles = demoCandles(symbol, timeframe, count).slice(-count);
    const bars = footprintFromTicks(demoTicks(symbol, timeframe, candles), {
      timeframe,
      rowSize,
      digits: symbol.digits,
    });
    return { ...base, source: "demo", bars, notice };
  };

  if (!ctraderApp()) {
    return NextResponse.json(
      demo("Demo footprint. Add your cTrader Open API keys to show tick history."),
    );
  }

  try {
    const ticks = await loadTicks(symbol, fromSeconds * 1000, Date.now());
    const bars = footprintFromTicks(ticksFromCtrader(ticks), {
      timeframe,
      rowSize,
      digits: symbol.digits,
    }).slice(-count);
    if (!bars.length) throw new Error("No ticks came back for this range.");
    return NextResponse.json({ ...base, source: "ctrader", bars } satisfies FootprintPayload);
  } catch (error) {
    return NextResponse.json(
      demo(`Tick history is not reachable (${(error as Error).message}). Showing a demo footprint.`),
    );
  }
}
