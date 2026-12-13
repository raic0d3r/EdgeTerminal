import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, getEntitlements } from "@/lib/features";
import { loadMarket } from "@/lib/market";
import { TIMEFRAMES, getSymbol, isTimeframe } from "@/lib/symbols";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to load market data." }, { status: 401 });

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

  // A deeper request costs one cTrader page (its own cap is 5000 bars).
  const count = Math.min(5000, Math.max(80, Number(params.get("count") ?? 1500)));

  try {
    const data = await loadMarket({
      symbol,
      timeframe,
      count,
      includeIndicators: can(entitlements, "analysis.indicators"),
      includeSignals: can(entitlements, "analysis.signals"),
      includeLevels: can(entitlements, "analysis.levels"),
    });
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: (error as Error).message }, { status: 502 });
  }
}
