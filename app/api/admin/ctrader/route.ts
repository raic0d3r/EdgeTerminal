import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { runConnectionCheck } from "@/lib/ctrader/check";
import { getTokenStatus, refreshAccessToken, saveTokenPair } from "@/lib/ctrader/token";
import { resetMarketSession } from "@/lib/market";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_TOKEN = 4096;

export async function POST(request: Request) {
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.json({ error: "Admins only." }, { status: 403 });
  }

  let body: { action?: string; accessToken?: string; refreshToken?: string } = {};
  try {
    body = (await request.json()) as typeof body;
  } catch {
    /* an empty body means test */
  }
  const action = body.action ?? "test";

  if (action === "manual") {
    if ((process.env.CTRADER_ENV ?? "live") !== "demo") {
      return NextResponse.json(
        { error: "Manual tokens are only for a demo environment. Set CTRADER_ENV=demo." },
        { status: 400 },
      );
    }

    const accessToken = (body.accessToken ?? "").trim();
    const refreshToken = (body.refreshToken ?? "").trim();
    if (!accessToken || !refreshToken) {
      return NextResponse.json(
        { error: "Paste both the access token and the refresh token." },
        { status: 400 },
      );
    }
    if (accessToken.length > MAX_TOKEN || refreshToken.length > MAX_TOKEN) {
      return NextResponse.json({ error: "A token is too long." }, { status: 400 });
    }

    try {
      saveTokenPair({ accessToken, refreshToken });
      resetMarketSession();
      return NextResponse.json({
        ok: true,
        message: "The demo tokens are saved.",
        status: getTokenStatus(),
      });
    } catch (error) {
      return NextResponse.json(
        { ok: false, error: (error as Error).message, status: getTokenStatus() },
        { status: 500 },
      );
    }
  }

  if (action === "refresh") {
    try {
      const token = await refreshAccessToken();
      return NextResponse.json({
        ok: true,
        message: "The refresh token gave a new access token.",
        expiresAt: token.expiresAt,
        status: getTokenStatus(),
      });
    } catch (error) {
      return NextResponse.json(
        { ok: false, error: (error as Error).message, status: getTokenStatus() },
        { status: 502 },
      );
    }
  }

  if (action !== "test") {
    return NextResponse.json({ error: "Unknown action." }, { status: 400 });
  }

  try {
    const result = await runConnectionCheck();
    return NextResponse.json(result);
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        error: (error as Error).message,
        steps: [{ name: "Connection check", ok: false, detail: (error as Error).message }],
        token: getTokenStatus(),
      },
      { status: 502 },
    );
  }
}
