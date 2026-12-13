import type { Candle, Timeframe } from "@/lib/types";
import { getSymbol } from "@/lib/symbols";
import { CTraderSession, ctraderApp, type CTraderApp } from "@/lib/ctrader/client";
import {
  currentToken,
  getAccessToken,
  getTokenStatus,
  refreshAccessToken,
  type TokenStatus,
} from "@/lib/ctrader/token";

export type CheckStep = { name: string; ok: boolean; detail: string };

export type CheckResult = {
  ok: boolean;
  steps: CheckStep[];
  accountId?: number;
  symbols?: number;
  sample?: { symbol: string; bars: number; lastClose: number; lastTime: string };
  token: TokenStatus;
};

type Probe = {
  accountId: number;
  symbols: number;
  sampleSymbol: string;
  bars: Candle[];
};

function normalize(value: string): string {
  return value.replace(/[^a-z0-9]/gi, "").toUpperCase();
}

async function probe(app: CTraderApp, accessToken: string): Promise<Probe> {
  const session = new CTraderSession({ ...app, accessToken });
  try {
    await session.connect();
    const symbols = await session.symbols();
    if (!symbols.length) throw new Error("The account returned no symbols.");

    const target =
      symbols.find((s) => normalize(s.symbolName) === "EURUSD") ??
      symbols.find((s) => normalize(s.symbolName).startsWith("EURUSD")) ??
      symbols[0];

    const catalog = getSymbol(target.symbolName);
    const digits = catalog?.digits ?? 5;
    const timeframe: Timeframe = "H1";
    const bars = await session.candles(target.symbolName, timeframe, 5, digits);

    return {
      accountId: session.accountId,
      symbols: symbols.length,
      sampleSymbol: target.symbolName,
      bars,
    };
  } finally {
    session.close();
  }
}

function isAuthError(error: unknown): boolean {
  const message = error instanceof Error ? error.message : String(error);
  return /token/i.test(message) || /\berror (1|104)\b/i.test(message);
}

function finish(steps: CheckStep[], extra: Partial<CheckResult> = {}): CheckResult {
  return {
    ok: steps.every((step) => step.ok) && steps.length > 0,
    steps,
    token: getTokenStatus(),
    ...extra,
  };
}

export async function runConnectionCheck(): Promise<CheckResult> {
  const steps: CheckStep[] = [];
  const app = ctraderApp();

  if (!app) {
    steps.push({
      name: "App credentials",
      ok: false,
      detail: "Set CTRADER_CLIENT_ID and CTRADER_CLIENT_SECRET in .env, then restart the server.",
    });
    return finish(steps);
  }

  steps.push({
    name: "App credentials",
    ok: true,
    detail: `Client id and secret are set. Environment: ${app.env}.`,
  });

  const current = currentToken();
  if (!current) {
    steps.push({
      name: "Access token",
      ok: false,
      detail: "No token. Press Connect cTrader, or add CTRADER_REFRESH_TOKEN to .env.",
    });
    return finish(steps);
  }

  let token: string | null = null;
  try {
    token = await getAccessToken();
  } catch (error) {
    steps.push({ name: "Access token", ok: false, detail: (error as Error).message });
    return finish(steps);
  }

  if (!token) {
    steps.push({ name: "Access token", ok: false, detail: "The token store returned no access token." });
    return finish(steps);
  }

  const status = getTokenStatus();
  steps.push({
    name: "Access token",
    ok: true,
    detail:
      status.source === "file"
        ? `Loaded from the token file${status.expiresAt ? `, expires ${new Date(status.expiresAt).toISOString()}` : ""}.`
        : "Loaded from the environment. The first refresh will write a token file.",
  });

  let result: Probe | null = null;
  try {
    result = await probe(app, token);
  } catch (error) {
    const firstError = (error as Error).message;

    if (!isAuthError(error) || !current.state.refreshToken) {
      steps.push({ name: "Live data", ok: false, detail: firstError });
      return finish(steps);
    }

    steps.push({
      name: "Live data",
      ok: false,
      detail: `${firstError}. Retrying with a fresh access token.`,
    });

    try {
      const refreshed = await refreshAccessToken();
      token = refreshed.accessToken;
      result = await probe(app, token);
      steps.push({
        name: "Token refresh",
        ok: true,
        detail: "The refresh token gave a new access token and the retry worked.",
      });
    } catch (retryError) {
      steps.push({ name: "Token refresh", ok: false, detail: (retryError as Error).message });
      return finish(steps);
    }
  }

  if (!result) {
    steps.push({ name: "Live data", ok: false, detail: "The check returned no result." });
    return finish(steps);
  }

  steps.push({
    name: "Connection and account auth",
    ok: true,
    detail: `cTrader accepted the session for account ${result.accountId}.`,
  });
  steps.push({
    name: "Symbol list",
    ok: true,
    detail: `${result.symbols} symbols are available on this account.`,
  });

  const last = result.bars[result.bars.length - 1];
  if (!last) {
    steps.push({ name: "Historical candles", ok: false, detail: "No H1 bars came back." });
    return finish(steps);
  }

  steps.push({
    name: "Historical candles",
    ok: true,
    detail: `${result.bars.length} H1 bars for ${result.sampleSymbol}, last close ${last.close} at ${new Date(
      last.time * 1000,
    ).toISOString()}.`,
  });

  return finish(steps, {
    accountId: result.accountId,
    symbols: result.symbols,
    sample: {
      symbol: result.sampleSymbol,
      bars: result.bars.length,
      lastClose: last.close,
      lastTime: new Date(last.time * 1000).toISOString(),
    },
  });
}
