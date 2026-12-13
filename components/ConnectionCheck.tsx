"use client";

import { useCallback, useEffect, useState } from "react";
import { formatDate } from "@/lib/format";
import type { CheckResult } from "@/lib/ctrader/check";
import type { TokenStatus } from "@/lib/ctrader/token";

function expiryLabel(status: TokenStatus): string {
  if (!status.expiresAt) return status.accessToken ? "Unknown (from env)" : "No token yet";
  const seconds = Math.max(0, Math.round((status.expiresAt - Date.now()) / 1000));
  if (seconds === 0) return "Expired";
  if (seconds < 3600) return `in ${Math.round(seconds / 60)} min`;
  if (seconds < 86400) return `in ${Math.round(seconds / 3600)} h`;
  return `in ${Math.round(seconds / 86400)} days`;
}

export function ConnectionCheck({ initialStatus }: { initialStatus: TokenStatus }) {
  const [status, setStatus] = useState<TokenStatus>(initialStatus);
  const [result, setResult] = useState<CheckResult | null>(null);
  const [busy, setBusy] = useState<"test" | "refresh" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [accessToken, setAccessToken] = useState("");
  const [refreshToken, setRefreshToken] = useState("");
  const [savingTokens, setSavingTokens] = useState(false);
  const [tokensSaved, setTokensSaved] = useState<string | null>(null);

  const run = useCallback(async (action: "test" | "refresh") => {
    setBusy(action);
    setError(null);
    try {
      const res = await fetch("/api/admin/ctrader", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as CheckResult & { error?: string; status?: TokenStatus };
      if (json.status) setStatus(json.status);
      if (action === "refresh") {
        if (!res.ok || json.error) setError(json.error ?? "Refresh failed.");
        else setResult(null);
      } else {
        setResult(json);
        if (!res.ok && json.error) setError(json.error);
      }
    } catch {
      setError("Network error. The server did not answer.");
    } finally {
      setBusy(null);
    }
  }, []);

  useEffect(() => {
    void run("test");
  }, [run]);

  const saveTokens = useCallback(async () => {
    setSavingTokens(true);
    setError(null);
    setTokensSaved(null);
    try {
      const res = await fetch("/api/admin/ctrader", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "manual", accessToken, refreshToken }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; status?: TokenStatus };
      if (json.status) setStatus(json.status);
      if (!res.ok || json.error) {
        setError(json.error ?? "Could not save the tokens.");
        return;
      }
      setAccessToken("");
      setRefreshToken("");
      setTokensSaved("Tokens saved. Testing the connection now…");
      await run("test");
    } catch {
      setError("Network error. The server did not answer.");
    } finally {
      setSavingTokens(false);
    }
  }, [accessToken, refreshToken, run]);

  const rows: { label: string; ok: boolean; text: string }[] = [
    {
      label: "Client id",
      ok: status.clientId,
      text: status.clientId ? "set" : "missing",
    },
    {
      label: "Client secret",
      ok: status.clientSecret,
      text: status.clientSecret ? "set" : "missing",
    },
    {
      label: "Redirect URI",
      ok: Boolean(status.redirectUri),
      text: status.redirectUri ?? "missing",
    },
    {
      label: "Encryption key",
      ok: status.encryptionKey,
      text: status.encryptionKey ? "set" : "missing",
    },
    {
      label: "Access token",
      ok: status.accessToken,
      text: status.accessToken ? `source: ${status.source}` : "missing",
    },
    {
      label: "Refresh token",
      ok: status.refreshToken,
      text: status.refreshToken ? "set, renewal is automatic" : "missing",
    },
    {
      label: "Token expiry",
      ok: Boolean(status.accessToken),
      text: expiryLabel(status),
    },
    {
      label: "Token file",
      ok: status.accessToken,
      text: status.encrypted ? "encrypted" : status.source === "env" ? "not used yet" : "plain text",
    },
    {
      label: "Environment",
      ok: true,
      text: status.env,
    },
  ];

  return (
    <div className="card">
      <div className="card-head">
        <div>
          <div className="card-title">Connection check</div>
          <p className="tiny" style={{ marginTop: 2 }}>
            The check opens a cTrader session, reads the symbol list and pulls a few H1 candles.
          </p>
        </div>
        <div className="row">
          <button
            className="btn sm"
            onClick={() => void run("refresh")}
            disabled={busy !== null || !status.refreshToken}
            title={status.refreshToken ? "Ask cTrader for a new access token" : "No refresh token set"}
          >
            {busy === "refresh" ? "Refreshing…" : "Refresh token now"}
          </button>
          <button className="btn sm primary" onClick={() => void run("test")} disabled={busy !== null}>
            {busy === "test" ? "Testing…" : "Test connection"}
          </button>
        </div>
      </div>

      <div className="kv-grid" style={{ marginBottom: 12 }}>
        {rows.map((row) => (
          <div className="kv" key={row.label}>
            <span>{row.label}</span>
            <b style={{ color: row.ok ? "var(--text)" : "var(--sell)" }}>{row.text}</b>
          </div>
        ))}
      </div>

      <div className="row between" style={{ marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
        <span className="tiny">
          Last refresh: {status.lastRefreshAt ? formatDate(status.lastRefreshAt) : "never"}
        </span>
        <span className="tiny">Tokens are renewed 5 minutes before they expire.</span>
      </div>

      {error && <div className="form-error" style={{ marginBottom: 10 }}>{error}</div>}
      {status.lastError && !error && (
        <div className="form-error" style={{ marginBottom: 10 }}>Last token error: {status.lastError}</div>
      )}

      <div className="step-list">
        {!result && busy === "test" && <div className="empty">Opening a connection…</div>}
        {result?.steps.map((step, index) => (
          <div className={`step ${step.ok ? "ok" : "bad"}`} key={`${step.name}-${index}`}>
            <span className="step-mark">{step.ok ? "✓" : "×"}</span>
            <div>
              <div style={{ fontWeight: 500 }}>{step.name}</div>
              <div className="step-detail">{step.detail}</div>
            </div>
          </div>
        ))}
      </div>

      {result?.ok && (
        <p className="tiny" style={{ marginTop: 10 }}>
          Live data works. The dashboard now reads candles from cTrader instead of the demo feed.
        </p>
      )}

      {status.env === "demo" && (
        <div style={{ borderTop: "1px solid var(--line)", marginTop: 14, paddingTop: 12 }}>
          <div className="card-title" style={{ marginBottom: 4 }}>
            Manual tokens (demo)
          </div>
          <p className="tiny" style={{ marginBottom: 10 }}>
            Paste tokens from the cTrader Playground. They replace the tokens in .env and are stored
            encrypted in the token file.
          </p>
          <div className="two-col" style={{ gap: 10 }}>
            <div className="field">
              <label htmlFor="et-access-token">Access token</label>
              <input
                id="et-access-token"
                className="input"
                type="password"
                autoComplete="off"
                value={accessToken}
                onChange={(event) => setAccessToken(event.target.value)}
                placeholder="Paste the access token"
              />
            </div>
            <div className="field">
              <label htmlFor="et-refresh-token">Refresh token</label>
              <input
                id="et-refresh-token"
                className="input"
                type="password"
                autoComplete="off"
                value={refreshToken}
                onChange={(event) => setRefreshToken(event.target.value)}
                placeholder="Paste the refresh token"
              />
            </div>
          </div>
          <div className="row" style={{ marginTop: 10 }}>
            <button
              className="btn sm primary"
              onClick={() => void saveTokens()}
              disabled={savingTokens || !accessToken.trim() || !refreshToken.trim()}
            >
              {savingTokens ? "Saving…" : "Save tokens"}
            </button>
            {tokensSaved && !error && <span className="small muted">{tokensSaved}</span>}
          </div>
        </div>
      )}
    </div>
  );
}
