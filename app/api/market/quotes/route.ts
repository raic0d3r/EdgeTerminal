import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { loadMarket } from "@/lib/market";
import { getSymbol } from "@/lib/symbols";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Quote = { price: number; changePct: number; digits: number; source: string };

const globalCache = globalThis as unknown as {
  __etQuotes?: Map<string, { quote: Quote; expires: number }>;
};

function cache(): Map<string, { quote: Quote; expires: number }> {
  if (!globalCache.__etQuotes) globalCache.__etQuotes = new Map();
  return globalCache.__etQuotes;
}

/** A light price snapshot: last daily close and change against the day before. */
export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to read quotes." }, { status: 401 });

  const wanted = (request.nextUrl.searchParams.get("symbols") ?? "")
    .split(",")
    .map((id) => id.trim().toUpperCase())
    .filter(Boolean)
    .slice(0, 6);

  const quotes: Record<string, Quote> = {};
  for (const id of wanted) {
    const symbol = getSymbol(id);
    if (!symbol) continue;

    const hit = cache().get(symbol.id);
    if (hit && hit.expires > Date.now()) {
      quotes[symbol.id] = hit.quote;
      continue;
    }

    try {
      const data = await loadMarket({
        symbol,
        timeframe: "D1",
        count: 80,
        includeSignals: false,
        includeIndicators: false,
        includeLevels: false,
      });
      const last = data.candles[data.candles.length - 1];
      const prev = data.candles[data.candles.length - 2] ?? last;
      if (!last) continue;
      const quote: Quote = {
        price: Number(last.close.toFixed(symbol.digits)),
        changePct: prev.close ? ((last.close - prev.close) / prev.close) * 100 : 0,
        digits: symbol.digits,
        source: data.source,
      };
      cache().set(symbol.id, { quote, expires: Date.now() + 20000 });
      quotes[symbol.id] = quote;
    } catch {
      // A missing quote is not an error for the whole strip.
    }
  }

  return NextResponse.json({ quotes, at: Date.now() });
}
