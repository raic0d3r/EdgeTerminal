import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, getEntitlements } from "@/lib/features";
import { loadMarket } from "@/lib/market";
import { getSymbol, isTimeframe } from "@/lib/symbols";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const entitlements = getEntitlements(user);
  if (!can(entitlements, "export.csv")) {
    return NextResponse.json({ error: "CSV export needs the Pro plan." }, { status: 403 });
  }

  const params = request.nextUrl.searchParams;
  const symbol = getSymbol(params.get("symbol") ?? "");
  const timeframe = params.get("timeframe") ?? "H1";
  if (!symbol || !isTimeframe(timeframe)) {
    return NextResponse.json({ error: "Unknown symbol or timeframe." }, { status: 400 });
  }

  const data = await loadMarket({
    symbol,
    timeframe,
    count: 500,
    includeIndicators: true,
    includeSignals: can(entitlements, "analysis.signals"),
    includeLevels: can(entitlements, "analysis.levels"),
  });

  const header = ["time_utc", "open", "high", "low", "close", "volume"].join(",");
  const rows = data.candles.map((c) =>
    [new Date(c.time * 1000).toISOString(), c.open, c.high, c.low, c.close, c.volume].join(","),
  );
  const meta = data.analysis
    ? [
        `# symbol=${symbol.name}`,
        `# timeframe=${timeframe}`,
        `# source=${data.source}`,
        `# generated=${data.analysis.generatedAt}`,
        `# bias=${data.analysis.bias}`,
        `# score=${data.analysis.score}`,
        `# confidence=${data.analysis.confidence}`,
      ]
    : [`# symbol=${symbol.name}`, `# timeframe=${timeframe}`, `# source=${data.source}`];

  const csv = [...meta, header, ...rows].join("\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${symbol.id}-${timeframe}.csv"`,
    },
  });
}
