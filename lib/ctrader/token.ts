import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/**
 * cTrader access tokens last about 30 days. This module exchanges the OAuth
 * authorisation code, stores the token pair (encrypted when a key is set),
 * refreshes the access token before it expires, and retries through the
 * refresh token. Docs: https://help.ctrader.com/open-api/account-authentication/
 */

const TOKEN_URL = "https://openapi.ctrader.com/apps/token";
const DEFAULT_EXPIRES_IN = 2_628_000; // seconds, from the documentation
const REFRESH_MARGIN_MS = 5 * 60 * 1000;
const ENC_CONTEXT = "edgeterminal:ctrader-token";
const ENC_VERSION = 2;

export type StoredToken = {
  accessToken: string;
  refreshToken?: string;
  /** ms since epoch. 0 means unknown (token loaded from env). */
  expiresAt: number;
  updatedAt: number;
  lastRefreshAt?: number;
  lastError?: string | null;
};

export type TokenStatus = {
  clientId: boolean;
  clientSecret: boolean;
  accessToken: boolean;
  refreshToken: boolean;
  source: "file" | "env" | "none";
  env: "live" | "demo";
  expiresAt: number | null;
  expiresInSeconds: number | null;
  lastRefreshAt: number | null;
  lastError: string | null;
  redirectUri: string | null;
  encryptionKey: boolean;
  encrypted: boolean;
};

export type TokenPair = { accessToken: string; refreshToken?: string; expiresIn?: number };

/** Reported when the token file cannot be read or decrypted. */
let storeError: string | null = null;

let inFlight: Promise<StoredToken> | null = null;

function tokenPath(): string {
  const dir = process.env.DATA_DIR || path.join(process.cwd(), "data");
  return path.join(dir, "ctrader-token.json");
}

/** The 32 byte AES key comes from CTRADER_TOKEN_ENCRYPTION_KEY. */
function encryptionKey(): Buffer | null {
  const raw = process.env.CTRADER_TOKEN_ENCRYPTION_KEY?.trim();
  if (!raw) return null;
  return crypto.scryptSync(raw, ENC_CONTEXT, 32);
}

export function ctraderRedirectUri(): string | null {
  const value = process.env.CTRADER_REDIRECT_URI?.trim();
  return value ? value : null;
}

type Envelope = { v: number; alg: string; iv: string; tag: string; data: string };

function normalize(parsed: Partial<StoredToken>): StoredToken {
  return {
    accessToken: typeof parsed.accessToken === "string" ? parsed.accessToken : "",
    refreshToken: parsed.refreshToken ? String(parsed.refreshToken) : undefined,
    expiresAt: Number(parsed.expiresAt ?? 0),
    updatedAt: Number(parsed.updatedAt ?? 0),
    lastRefreshAt: parsed.lastRefreshAt ? Number(parsed.lastRefreshAt) : undefined,
    lastError: parsed.lastError ?? null,
  };
}

function decrypt(envelope: Envelope): StoredToken {
  const key = encryptionKey();
  if (!key) throw new Error("The token file is encrypted. Set CTRADER_TOKEN_ENCRYPTION_KEY.");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(envelope.iv, "base64"));
  decipher.setAuthTag(Buffer.from(envelope.tag, "base64"));
  const plain = Buffer.concat([
    decipher.update(Buffer.from(envelope.data, "base64")),
    decipher.final(),
  ]).toString("utf8");
  return normalize(JSON.parse(plain) as Partial<StoredToken>);
}

function readStored(): { state: StoredToken; encrypted: boolean } | null {
  storeError = null;
  let raw: string;
  try {
    raw = fs.readFileSync(tokenPath(), "utf8");
  } catch {
    return null;
  }

  let parsed: Partial<StoredToken> & Partial<Envelope>;
  try {
    parsed = JSON.parse(raw);
  } catch {
    storeError = "The token file is not valid JSON.";
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;

  if (parsed.v === ENC_VERSION && parsed.alg === "aes-256-gcm") {
    try {
      return { state: decrypt(parsed as Envelope), encrypted: true };
    } catch (error) {
      const message = (error as Error).message;
      storeError = message.includes("CTRADER_TOKEN_ENCRYPTION_KEY")
        ? message
        : `Cannot decrypt the token file. CTRADER_TOKEN_ENCRYPTION_KEY changed. Delete the file and press Connect cTrader. (${message})`;
      return null;
    }
  }

  // Older plain file, or a key that was added later. It is re-encrypted on the next save.
  return { state: normalize(parsed), encrypted: false };
}

function writeStored(state: StoredToken): void {
  const file = tokenPath();
  fs.mkdirSync(path.dirname(file), { recursive: true });

  const key = encryptionKey();
  let body: string;
  if (key) {
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const data = Buffer.concat([cipher.update(JSON.stringify(state), "utf8"), cipher.final()]);
    const envelope: Envelope = {
      v: ENC_VERSION,
      alg: "aes-256-gcm",
      iv: iv.toString("base64"),
      tag: cipher.getAuthTag().toString("base64"),
      data: data.toString("base64"),
    };
    body = JSON.stringify(envelope, null, 2);
  } else {
    body = JSON.stringify(state, null, 2);
  }

  // Write beside the target, then rename, so a crash cannot leave half a file.
  const tmp = `${file}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, body, { mode: 0o600 });
  fs.renameSync(tmp, file);
  try {
    fs.chmodSync(file, 0o600);
  } catch {
    /* mode is best effort on some file systems */
  }
}

function envToken(): StoredToken | null {
  const accessToken = process.env.CTRADER_ACCESS_TOKEN?.trim() ?? "";
  const refreshToken = process.env.CTRADER_REFRESH_TOKEN?.trim() || undefined;
  if (!accessToken && !refreshToken) return null;
  return { accessToken, refreshToken, expiresAt: 0, updatedAt: 0, lastError: null };
}

/** The token file wins over the environment, so a refreshed token survives restarts. */
export function currentToken(): { state: StoredToken; source: "file" | "env"; encrypted: boolean } | null {
  const stored = readStored();
  if (stored && (stored.state.accessToken || stored.state.refreshToken)) {
    return { state: stored.state, source: "file", encrypted: stored.encrypted };
  }
  const fromEnv = envToken();
  if (fromEnv) return { state: fromEnv, source: "env", encrypted: false };
  return null;
}

function credentials(): { clientId: string; clientSecret: string } {
  const clientId = process.env.CTRADER_CLIENT_ID?.trim();
  const clientSecret = process.env.CTRADER_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new Error("Set CTRADER_CLIENT_ID and CTRADER_CLIENT_SECRET first.");
  }
  return { clientId, clientSecret };
}

type TokenResponse = {
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
  errorCode?: string | null;
  description?: string | null;
};

/** The documented example uses POST; GET is accepted as a fallback. */
async function callTokenEndpoint(params: Record<string, string>): Promise<TokenResponse> {
  const query = new URLSearchParams(params);
  let lastProblem = "The token endpoint did not answer.";

  for (const method of ["POST", "GET"] as const) {
    const url = method === "GET" ? `${TOKEN_URL}?${query.toString()}` : TOKEN_URL;
    try {
      const res = await fetch(url, {
        method,
        headers: {
          Accept: "application/json",
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: method === "POST" ? query.toString() : undefined,
        cache: "no-store",
      });
      const text = await res.text();
      let json: TokenResponse | null = null;
      try {
        json = JSON.parse(text) as TokenResponse;
      } catch {
        json = null;
      }
      if (json && (json.accessToken || json.errorCode)) return json;
      lastProblem = `Token endpoint returned ${res.status}.`;
      if (res.status === 404 || res.status === 405 || res.status === 415) continue;
      throw new Error(`${lastProblem} ${text.slice(0, 160)}`.trim());
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Token endpoint")) throw error;
      lastProblem = (error as Error).message;
    }
  }

  throw new Error(lastProblem);
}

/**
 * Exchange the one-time code from the callback for a token pair.
 * The code lasts one minute, so this runs as soon as cTrader redirects back.
 */
export async function exchangeAuthorizationCode(code: string, redirectUri: string): Promise<TokenPair> {
  const { clientId, clientSecret } = credentials();
  const json = await callTokenEndpoint({
    grant_type: "authorization_code",
    code,
    redirect_uri: redirectUri,
    client_id: clientId,
    client_secret: clientSecret,
  });

  if (!json.accessToken || json.errorCode) {
    throw new Error(
      `cTrader rejected the code (${json.errorCode ?? "unknown"}): ${json.description ?? "no description"}`,
    );
  }

  return {
    accessToken: json.accessToken,
    refreshToken: json.refreshToken,
    expiresIn: Number(json.expiresIn ?? DEFAULT_EXPIRES_IN),
  };
}

/** Store a token pair from the callback or the Playground. */
export function saveTokenPair(pair: TokenPair): StoredToken {
  const now = Date.now();
  const state: StoredToken = {
    accessToken: pair.accessToken,
    refreshToken: pair.refreshToken,
    expiresAt: now + Number(pair.expiresIn ?? DEFAULT_EXPIRES_IN) * 1000,
    updatedAt: now,
    lastRefreshAt: now,
    lastError: null,
  };
  writeStored(state);
  return state;
}

function persistError(message: string): void {
  const current = currentToken();
  if (!current) return;
  try {
    writeStored({
      ...current.state,
      updatedAt: Date.now(),
      lastError: message,
    });
  } catch {
    /* the token still works in memory for this process */
  }
}

/**
 * Exchange the refresh token for a new access token.
 * Concurrent calls share one request, because the old refresh token is invalidated.
 */
export async function refreshAccessToken(): Promise<StoredToken> {
  if (inFlight) return inFlight;

  const attempt = (async () => {
    const current = currentToken()?.state;
    const refreshToken = current?.refreshToken;
    if (!refreshToken) {
      throw new Error(
        "No refresh token. Press Connect cTrader on this page, or add CTRADER_REFRESH_TOKEN to .env.",
      );
    }

    const { clientId, clientSecret } = credentials();
    const json = await callTokenEndpoint({
      grant_type: "refresh_token",
      refresh_token: refreshToken,
      client_id: clientId,
      client_secret: clientSecret,
    });
    if (!json.accessToken || json.errorCode) {
      const code = json.errorCode ?? "unknown";
      throw new Error(`Refresh failed (${code}): ${json.description ?? "no description"}`);
    }

    const state: StoredToken = {
      accessToken: json.accessToken,
      refreshToken: json.refreshToken ?? refreshToken,
      expiresAt: Date.now() + Number(json.expiresIn ?? DEFAULT_EXPIRES_IN) * 1000,
      updatedAt: Date.now(),
      lastRefreshAt: Date.now(),
      lastError: null,
    };
    writeStored(state);
    return state;
  })();

  inFlight = attempt;
  try {
    return await attempt;
  } catch (error) {
    persistError((error as Error).message);
    throw error;
  } finally {
    inFlight = null;
  }
}

/**
 * Return a usable access token. Refreshes when the token is missing, expired,
 * or inside the 5 minute safety window.
 */
export async function getAccessToken(options: { forceRefresh?: boolean } = {}): Promise<string | null> {
  const current = currentToken();
  if (!current) return null;
  const { state } = current;

  const expired = state.expiresAt > 0 && state.expiresAt - Date.now() < REFRESH_MARGIN_MS;
  const needsRefresh = Boolean(options.forceRefresh) || !state.accessToken || expired;
  if (!needsRefresh) return state.accessToken;

  if (!state.refreshToken) {
    if (state.accessToken) return state.accessToken;
    return null;
  }

  try {
    const next = await refreshAccessToken();
    return next.accessToken;
  } catch (error) {
    if (state.accessToken) return state.accessToken;
    throw error;
  }
}

export function getTokenStatus(): TokenStatus {
  const current = currentToken();
  const expiresAt = current?.state.expiresAt || null;
  return {
    clientId: Boolean(process.env.CTRADER_CLIENT_ID?.trim()),
    clientSecret: Boolean(process.env.CTRADER_CLIENT_SECRET?.trim()),
    accessToken: Boolean(current?.state.accessToken),
    refreshToken: Boolean(current?.state.refreshToken),
    source: current?.source ?? "none",
    env: process.env.CTRADER_ENV === "demo" ? "demo" : "live",
    expiresAt,
    expiresInSeconds: expiresAt ? Math.max(0, Math.round((expiresAt - Date.now()) / 1000)) : null,
    lastRefreshAt: current?.state.lastRefreshAt ?? null,
    lastError: storeError ?? current?.state.lastError ?? null,
    redirectUri: ctraderRedirectUri(),
    encryptionKey: Boolean(process.env.CTRADER_TOKEN_ENCRYPTION_KEY?.trim()),
    encrypted: current?.encrypted ?? false,
  };
}

export function tokenFileLocation(): string {
  const absolute = tokenPath();
  const root = process.cwd();
  return absolute.startsWith(`${root}/`) ? absolute.slice(root.length + 1) : absolute;
}
