import { randomBytes } from "node:crypto";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { STATE_COOKIE, authorizationUrl } from "@/lib/ctrader/oauth";
import { ctraderRedirectUri } from "@/lib/ctrader/token";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Sends the admin to the cTrader login page to allow access for this app. */
export async function GET(request: Request) {
  const origin = new URL(request.url).origin;
  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const fail = (message: string) =>
    NextResponse.redirect(new URL(`/admin/connection?error=${encodeURIComponent(message)}`, origin));

  const clientId = process.env.CTRADER_CLIENT_ID?.trim();
  if (!clientId) return fail("Set CTRADER_CLIENT_ID and restart the server.");

  const redirectUri = ctraderRedirectUri();
  if (!redirectUri) return fail("Set CTRADER_REDIRECT_URI to your callback URL and restart the server.");

  const state = randomBytes(24).toString("hex");
  const res = NextResponse.redirect(authorizationUrl({ clientId, redirectUri }));
  res.cookies.set(STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 600,
  });
  return res;
}
