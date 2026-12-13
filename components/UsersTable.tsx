"use client";

import { useRouter } from "next/navigation";
import { Fragment, useState } from "react";
import { formatDate } from "@/lib/format";
import type { FeatureRow, GrantRow, PublicUser } from "@/lib/store";

export function UsersTable({
  users,
  features,
  grants,
  currentUserId,
}: {
  users: PublicUser[];
  features: FeatureRow[];
  grants: GrantRow[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [expanded, setExpanded] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [passwords, setPasswords] = useState<Record<string, string>>({});
  const [overrides, setOverrides] = useState<Record<string, boolean | null>>(() => {
    const map: Record<string, boolean | null> = {};
    for (const grant of grants) map[`${grant.user_id}:${grant.feature_key}`] = grant.enabled === 1;
    return map;
  });

  async function patch(userId: string, body: Record<string, unknown>) {
    setBusy(userId);
    setError(null);
    const res = await fetch("/api/admin/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, ...body }),
    });
    if (!res.ok) {
      const payload = (await res.json()) as { error?: string };
      setError(payload.error ?? "Update failed.");
    }
    setBusy(null);
    router.refresh();
  }

  async function grant(userId: string, featureKey: string, enabled: boolean | null) {
    setOverrides((prev) => ({ ...prev, [`${userId}:${featureKey}`]: enabled }));
    setError(null);
    const res = await fetch("/api/admin/grants", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ userId, featureKey, enabled }),
    });
    if (!res.ok) {
      const payload = (await res.json()) as { error?: string };
      setError(payload.error ?? "Update failed.");
    }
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
              <th>User</th>
              <th>Plan</th>
              <th>Role</th>
              <th>Status</th>
              <th>Joined</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              const isOpen = expanded === user.id;
              return (
                <Fragment key={user.id}>
                  <tr>
                    <td>
                      <div style={{ fontWeight: 500 }}>{user.name}</div>
                      <div className="cell-email">{user.email}</div>
                    </td>
                    <td>
                      <select
                        className="select sm"
                        value={user.plan}
                        disabled={busy === user.id}
                        onChange={(event) => void patch(user.id, { plan: event.target.value })}
                      >
                        <option value="free">Free</option>
                        <option value="pro">Pro</option>
                      </select>
                    </td>
                    <td>
                      <select
                        className="select sm"
                        value={user.role}
                        disabled={busy === user.id || isSelf}
                        onChange={(event) => void patch(user.id, { role: event.target.value })}
                      >
                        <option value="user">User</option>
                        <option value="admin">Admin</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge ${user.status === "active" ? "live" : "sell"}`}>
                        {user.status === "active" ? "ACTIVE" : "SUSPENDED"}
                      </span>
                    </td>
                    <td className="cell-email">{formatDate(user.created_at)}</td>
                    <td>
                      <div className="cell-actions">
                        <button className="btn sm" onClick={() => setExpanded(isOpen ? null : user.id)}>
                          {isOpen ? "Hide access" : "Features"}
                        </button>
                        <button
                          className={`btn sm ${user.status === "active" ? "danger" : ""}`}
                          disabled={isSelf || busy === user.id}
                          onClick={() =>
                            void patch(user.id, {
                              status: user.status === "active" ? "suspended" : "active",
                            })
                          }
                        >
                          {user.status === "active" ? "Suspend" : "Reactivate"}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td colSpan={6} style={{ padding: 0, background: "#080d13" }}>
                        <div className="grant-panel">
                          <div className="row between" style={{ marginBottom: 10, flexWrap: "wrap", gap: 6 }}>
                            <span className="tiny">
                              Per-user access · overrides the plan for {user.email}
                            </span>
                            <span className="tiny">Default = plan</span>
                          </div>
                          <div className="grant-grid">
                            {features.map((feature) => {
                              const value = overrides[`${user.id}:${feature.key}`] ?? null;
                              return (
                                <div className="grant-item" key={feature.key}>
                                  <span className="name">
                                    {feature.name}
                                    <span className="tiny" style={{ display: "block" }}>
                                      {feature.key}
                                    </span>
                                  </span>
                                  <select
                                    className="select sm"
                                    value={value === null ? "default" : value ? "allow" : "block"}
                                    onChange={(event) => {
                                      const next =
                                        event.target.value === "default"
                                          ? null
                                          : event.target.value === "allow";
                                      void grant(user.id, feature.key, next);
                                    }}
                                  >
                                    <option value="default">Default</option>
                                    <option value="allow">Allow</option>
                                    <option value="block">Block</option>
                                  </select>
                                </div>
                              );
                            })}
                          </div>
                          <div className="row" style={{ marginTop: 12 }}>
                            <input
                              className="input sm"
                              style={{ maxWidth: 260, height: 32 }}
                              type="text"
                              placeholder="New password (min 8 chars)"
                              value={passwords[user.id] ?? ""}
                              onChange={(event) =>
                                setPasswords((prev) => ({ ...prev, [user.id]: event.target.value }))
                              }
                            />
                            <button
                              className="btn sm"
                              disabled={(passwords[user.id] ?? "").length < 8}
                              onClick={() => {
                                void patch(user.id, { password: passwords[user.id] });
                                setPasswords((prev) => ({ ...prev, [user.id]: "" }));
                              }}
                            >
                              Set password
                            </button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
