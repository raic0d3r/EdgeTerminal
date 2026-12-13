import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { STATE_COOKIE } from "@/lib/ctrader/oauth";
import {
  ctraderRedirectUri,
  exchangeAuthorizationCode,
  saveTokenPair,
} from "@/lib/ctrader/token";
import { resetMarketSession } from "@/lib/market";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CONNECTION_PAGE = "/admin/connection";

/** cTrader sends the browser back here with a one-time authorisation code. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const origin = url.origin;

  const admin = await getCurrentUser();
  if (!admin || admin.role !== "admin") {
    return NextResponse.redirect(new URL("/login", origin));
  }

  const fail = (message: string) => {
    const res = NextResponse.redirect(
      new URL(`${CONNECTION_PAGE}?error=${encodeURIComponent(message)}`, origin),
    );
    res.cookies.delete(STATE_COOKIE);
    return res;
  };

  const jar = await cookies();
  if (!jar.get(STATE_COOKIE)?.value) {
    return fail("The login attempt expired. Press Connect cTrader again.");
  }

  const oauthError = url.searchParams.get("error_description") ?? url.searchParams.get("error");
  if (oauthError) return fail(`cTrader refused the request: ${oauthError}`);

  const code = url.searchParams.get("code");
  if (!code) return fail("cTrader did not return an authorisation code.");

  const redirectUri = ctraderRedirectUri();
  if (!redirectUri) return fail("Set CTRADER_REDIRECT_URI and restart the server.");

  try {
    const pair = await exchangeAuthorizationCode(code, redirectUri);
    saveTokenPair(pair);
    resetMarketSession();

    const res = NextResponse.redirect(new URL(`${CONNECTION_PAGE}?connected=1`, origin));
    res.cookies.delete(STATE_COOKIE);
    return res;
  } catch (error) {
    return fail((error as Error).message);
  }
}
