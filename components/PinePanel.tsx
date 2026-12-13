"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { VelaChartHandle } from "@/components/VelaChart";
import { defaultScriptName } from "@/lib/pine-scripts";
import type { SavedPineScript } from "@/lib/types";

const STORAGE_KEY = "et.pine.script";

const EXAMPLE = `//@version=6
indicator("EMA cross", overlay=true)
plot(ta.ema(close, 9), "EMA 9", color.blue)
plot(ta.ema(close, 21), "EMA 21", color.orange)`;

export function PinePanel({
  chart,
  resetKey,
  scripts,
  onScriptsChange,
}: {
  chart: VelaChartHandle | null;
  resetKey: string;
  scripts: SavedPineScript[];
  onScriptsChange: (list: SavedPineScript[]) => void;
}) {
  const [code, setCode] = useState(EXAMPLE);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [hasIndicator, setHasIndicator] = useState(false);
  const indicatorRef = useRef<unknown>(null);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      setCode(saved);
      setName(defaultScriptName(saved));
    }
  }, []);

  const clearIndicator = useCallback(() => {
    if (chart && indicatorRef.current) {
      chart.removeIndicator(indicatorRef.current);
      indicatorRef.current = null;
      setHasIndicator(false);
    }
  }, [chart]);

  useEffect(() => {
    clearIndicator();
    setError(null);
    setMessage(null);
  }, [resetKey, clearIndicator]);

  const run = useCallback(() => {
    if (!chart) {
      setError("The chart is still loading. Try again in a moment.");
      return;
    }
    setBusy(true);
    setError(null);
    setMessage(null);

    clearIndicator();
    try {
      const handle = chart.addIndicator(code);
      indicatorRef.current = handle;
      setHasIndicator(true);
      handle.on("ready", () => {
        setBusy(false);
        setMessage("Script is running on the chart.");
      });
      handle.on("error", (payload) => {
        setBusy(false);
        const detail = (payload as { error?: unknown })?.error;
        setError(detail instanceof Error ? detail.message : String(detail ?? "The script failed."));
      });
      try {
        window.localStorage.setItem(STORAGE_KEY, code);
      } catch {
        /* a very large script cannot be saved, but it still runs */
      }
    } catch (failure) {
      setBusy(false);
      setError((failure as Error).message);
    }
  }, [chart, clearIndicator, code]);

  const save = useCallback(async () => {
    const title = name.trim() || defaultScriptName(code);
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/pine/scripts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: title, source: code }),
      });
      const payload = (await res.json()) as { scripts?: SavedPineScript[]; error?: string };
      if (!res.ok || payload.error) {
        setError(payload.error ?? "Could not save the script.");
        return;
      }
      setName(title);
      if (payload.scripts) onScriptsChange(payload.scripts);
      setMessage(`Saved "${title}". Open Indicators on the chart to add it any time.`);
    } catch {
      setError("Network error. The script was not saved.");
    } finally {
      setSaving(false);
    }
  }, [code, name, onScriptsChange]);

  const forget = useCallback(
    async (item: SavedPineScript) => {
      setSaving(true);
      setError(null);
      try {
        const res = await fetch(`/api/pine/scripts?id=${encodeURIComponent(item.id)}`, { method: "DELETE" });
        const payload = (await res.json()) as { scripts?: SavedPineScript[]; error?: string };
        if (!res.ok || payload.error) {
          setError(payload.error ?? "Could not remove the script.");
          return;
        }
        if (payload.scripts) onScriptsChange(payload.scripts);
        setMessage(`Removed "${item.name}" from the Indicators list.`);
      } catch {
        setError("Network error. The script was not removed.");
      } finally {
        setSaving(false);
      }
    },
    [onScriptsChange],
  );

  return (
    <div style={{ borderTop: "1px solid var(--line)", marginTop: 12, paddingTop: 12 }}>
      <div className="card-head" style={{ marginBottom: 8 }}>
        <div>
          <div className="card-title">Pine Script</div>
          <p className="tiny" style={{ marginTop: 2 }}>
            Runs on the chart above. Overlay plots draw on price; others get their own pane.
          </p>
        </div>
        <div className="row">
          <button
            className="btn sm ghost"
            onClick={() => {
              setCode(EXAMPLE);
              setName(defaultScriptName(EXAMPLE));
            }}
            disabled={busy}
            title="Load the example script"
          >
            Example
          </button>
          <button className="btn sm primary" onClick={run} disabled={busy}>
            {busy ? "Running…" : "Run script"}
          </button>
          {hasIndicator && (
            <button
              className="btn sm ghost"
              onClick={() => {
                clearIndicator();
                setMessage("Script removed from the chart.");
              }}
            >
              Remove
            </button>
          )}
        </div>
      </div>

      <textarea
        className="input"
        spellCheck={false}
        value={code}
        onChange={(event) => setCode(event.target.value)}
        rows={8}
        style={{
          height: "auto",
          padding: "10px 12px",
          fontFamily: "var(--mono)",
          fontSize: 12,
          lineHeight: 1.6,
          resize: "vertical",
          whiteSpace: "pre",
        }}
        aria-label="Pine Script source"
      />

      <div className="row" style={{ marginTop: 8, alignItems: "flex-end" }}>
        <div className="field" style={{ flex: 1, minWidth: 160 }}>
          <label htmlFor="et-pine-name" className="tiny">
            Indicator name
          </label>
          <input
            id="et-pine-name"
            className="input"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={defaultScriptName(code)}
            maxLength={60}
            style={{ height: 36 }}
          />
        </div>
        <button
          className="btn sm"
          onClick={() => void save()}
          disabled={saving || !code.trim()}
          title="Save this script to your account's Indicators list"
        >
          {saving ? "Saving…" : "Save to indicators"}
        </button>
      </div>

      {scripts.length > 0 && (
        <div className="row" style={{ marginTop: 8, flexWrap: "wrap", gap: 6 }}>
          {scripts.map((item) => (
            <button
              key={item.id}
              className="btn sm ghost"
              onClick={() => void forget(item)}
              title="Remove this saved script"
              style={{ fontSize: 11 }}
            >
              {item.name} ×
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="form-error" style={{ marginTop: 8 }}>
          {error}
        </div>
      )}
      {message && !error && (
        <p className="tiny" style={{ marginTop: 8 }}>
          {message}
        </p>
      )}
    </div>
  );
}
