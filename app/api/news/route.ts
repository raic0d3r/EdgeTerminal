import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { marketNews } from "@/lib/news";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in to read the news." }, { status: 401 });

  try {
    const items = await marketNews();
    return NextResponse.json({ items, fetchedAt: Date.now() });
  } catch (error) {
    return NextResponse.json({ items: [], error: (error as Error).message }, { status: 200 });
  }
}
