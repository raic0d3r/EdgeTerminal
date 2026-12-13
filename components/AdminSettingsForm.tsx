"use client";

import { useState } from "react";

export function AdminSettingsForm({ initialTelegram }: { initialTelegram: string }) {
  const [value, setValue] = useState(initialTelegram);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  async function save() {
    setSaving(true);
    setStatus(null);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ telegramUrl: value.trim() }),
      });
      const payload = (await res.json()) as { telegramUrl?: string; error?: string };
      if (!res.ok) {
        setStatus({ ok: false, text: payload.error ?? "Could not save the link." });
        return;
      }
      setValue(payload.telegramUrl ?? "");
      setStatus({
        ok: true,
        text: payload.telegramUrl ? "Saved. The button now shows on the terminal." : "Link cleared.",
      });
    } catch {
      setStatus({ ok: false, text: "Network error. Try again." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="stack" style={{ gap: 10 }}>
      <p className="small muted">
        Paste your Telegram group or channel link. The terminal shows a “Join Telegram” button that
        opens it in a new tab. Leave the field empty to hide the button.
      </p>
      <div className="row" style={{ alignItems: "stretch", gap: 8 }}>
        <input
          className="input"
          type="url"
          placeholder="https://t.me/your_channel"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          aria-label="Telegram link"
        />
        <button className="btn primary" onClick={() => void save()} disabled={saving}>
          {saving ? <span className="spin" /> : "Save"}
        </button>
      </div>
      {status && <div className={status.ok ? "form-ok" : "form-error"}>{status.text}</div>}
    </div>
  );
}
