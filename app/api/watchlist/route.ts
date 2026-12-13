import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { can, getEntitlements } from "@/lib/features";
import { addWatchlist, listWatchlist, removeWatchlist } from "@/lib/store";
import { getSymbol } from "@/lib/symbols";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  return NextResponse.json({ symbols: listWatchlist(user.id) });
}

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });
  if (!can(getEntitlements(user), "watchlist")) {
    return NextResponse.json({ error: "The watchlist is not in your plan." }, { status: 403 });
  }

  const body = (await request.json()) as { symbol?: string };
  const symbol = getSymbol(body.symbol ?? "");
  if (!symbol) return NextResponse.json({ error: "Unknown symbol." }, { status: 400 });

  addWatchlist(user.id, symbol.id);
  return NextResponse.json({ symbols: listWatchlist(user.id) });
}

export async function DELETE(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Not signed in." }, { status: 401 });

  const symbol = getSymbol(request.nextUrl.searchParams.get("symbol") ?? "");
  if (!symbol) return NextResponse.json({ error: "Unknown symbol." }, { status: 400 });

  removeWatchlist(user.id, symbol.id);
  return NextResponse.json({ symbols: listWatchlist(user.id) });
}
