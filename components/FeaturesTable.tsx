"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import type { FeatureRow } from "@/lib/store";

export function FeaturesTable({ features }: { features: FeatureRow[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);

  async function update(key: string, patch: { tier?: string; enabled?: boolean }) {
    setSaving(key);
    setError(null);
    const res = await fetch("/api/admin/features", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key, ...patch }),
    });
    if (!res.ok) {
      const payload = (await res.json()) as { error?: string };
      setError(payload.error ?? "Update failed.");
    }
    setSaving(null);
    router.refresh();
  }

  return (
    <div>
      {error && (
        <div className="form-error" style={{ marginBottom: 10 }}>
          {error}
        </div>
      )}
      <div className="table-wrap">
        <table className="data">
          <thead>
            <tr>
              <th>Feature</th>
              <th>Key</th>
              <th>Tier</th>
              <th>Global switch</th>
              <th>Effect</th>
            </tr>
          </thead>
          <tbody>
            {features.map((feature) => (
              <tr key={feature.key}>
                <td>
                  <div style={{ fontWeight: 500 }}>{feature.name}</div>
                  <div className="cell-email">{feature.description}</div>
                </td>
                <td className="cell-email num">{feature.key}</td>
                <td>
                  <select
                    className="select sm"
                    value={feature.tier}
                    disabled={saving === feature.key}
                    onChange={(event) => void update(feature.key, { tier: event.target.value })}
                  >
                    <option value="free">Free</option>
                    <option value="pro">Paid (Pro)</option>
                  </select>
                </td>
                <td>
                  <label className="row" style={{ gap: 8, cursor: "pointer" }}>
                    <input
                      type="checkbox"
                      checked={feature.enabled === 1}
                      disabled={saving === feature.key}
                      onChange={(event) =>
                        void update(feature.key, { enabled: event.target.checked })
                      }
                    />
                    <span className="small muted">{feature.enabled ? "On" : "Off for everyone"}</span>
                  </label>
                </td>
                <td>
                  <span className={`badge ${feature.enabled ? (feature.tier === "pro" ? "pro" : "free") : "sell"}`}>
                    {feature.enabled ? (feature.tier === "pro" ? "PRO ONLY" : "ALL USERS") : "DISABLED"}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
