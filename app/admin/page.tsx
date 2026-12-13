import { AdminSettingsForm } from "@/components/AdminSettingsForm";
import { AppShell } from "@/components/AppShell";
import { UsersTable } from "@/components/UsersTable";
import { timeAgo } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";
import { getSetting, SETTING_TELEGRAM } from "@/lib/settings";
import { adminStats, listAudit, listFeatures, listGrants, listUsers } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const admin = await requireAdmin();
  const stats = adminStats();
  const users = listUsers();
  const features = listFeatures();
  const grants = listGrants();
  const audit = listAudit(20);
  const telegramUrl = getSetting(SETTING_TELEGRAM) ?? "";

  return (
    <AppShell
      user={admin}
      active="admin"
      title="Admin overview"
      subtitle="Accounts, plans and the access log."
    >
      <div className="stat-grid">
        <div className="stat">
          <div className="stat-label">Total users</div>
          <div className="stat-value">{stats.total}</div>
          <div className="stat-note">{stats.admins} admin(s)</div>
        </div>
        <div className="stat">
          <div className="stat-label">Active</div>
          <div className="stat-value" style={{ color: "var(--buy)" }}>
            {stats.active}
          </div>
          <div className="stat-note">{stats.suspended} suspended</div>
        </div>
        <div className="stat">
          <div className="stat-label">Pro plan</div>
          <div className="stat-value" style={{ color: "var(--violet)" }}>
            {stats.pro}
          </div>
          <div className="stat-note">{stats.total - stats.pro} on free</div>
        </div>
        <div className="stat">
          <div className="stat-label">Features</div>
          <div className="stat-value">{features.length}</div>
          <div className="stat-note">{features.filter((f) => f.tier === "pro").length} paid</div>
        </div>
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Telegram button</div>
            <p className="tiny" style={{ marginTop: 2 }}>
              The terminal shows this link above the chart.
            </p>
          </div>
        </div>
        <AdminSettingsForm initialTelegram={telegramUrl} />
      </div>

      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Users and access</div>
            <p className="tiny" style={{ marginTop: 2 }}>
              Change a plan, make a user admin, suspend an account, or set a feature override.
            </p>
          </div>
          <span className="badge neutral">{users.length} accounts</span>
        </div>
        <UsersTable
          users={users}
          features={features}
          grants={grants}
          currentUserId={admin.id}
        />
      </div>

      <div className="card">
        <div className="card-head">
          <div className="card-title">Recent activity</div>
          <span className="badge neutral">last {audit.length}</span>
        </div>
        <div className="audit-list">
          {audit.length === 0 && <div className="empty">No activity yet.</div>}
          {audit.map((row) => (
            <div className="audit-row" key={row.id}>
              <span className="audit-action">{row.action}</span>
              <span style={{ flex: 1 }}>{row.detail}</span>
              <span className="tiny" style={{ whiteSpace: "nowrap" }}>
                {timeAgo(row.created_at)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AppShell>
  );
}
