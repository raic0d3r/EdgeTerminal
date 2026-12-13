import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import { initials } from "@/lib/format";
import type { PublicUser } from "@/lib/store";

type NavItem = { href: string; label: string; key: string; adminOnly?: boolean };

const NAV: NavItem[] = [
  { href: "/dashboard", label: "Terminal", key: "dashboard" },
  { href: "/admin", label: "Overview", key: "admin", adminOnly: true },
  { href: "/admin/features", label: "Feature access", key: "features", adminOnly: true },
  { href: "/admin/connection", label: "Connection", key: "connection", adminOnly: true },
];

export function AppShell({
  user,
  active,
  title,
  subtitle,
  strip,
  children,
}: {
  user: PublicUser;
  active: string;
  title: string;
  subtitle?: string;
  /** A bar above the page header, used by the terminal for news and the quote. */
  strip?: React.ReactNode;
  children: React.ReactNode;
}) {
  const items = NAV.filter((item) => !item.adminOnly || user.role === "admin");

  return (
    <div className="shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard">
          <span className="brand-mark">E</span>
          <span>EDGE TERMINAL</span>
        </Link>

        <nav className="nav">
          <div className="tiny nav-label">Workspace</div>
          {items.map((item) => (
            <Link
              key={item.key}
              href={item.href}
              className={`nav-link${active === item.key ? " active" : ""}`}
            >
              <span>{item.label}</span>
              {item.key === "admin" && user.role === "admin" && <span className="badge admin">A</span>}
            </Link>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="user-chip">
            <span className="avatar">{initials(user.name)}</span>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 12.5, overflow: "hidden", textOverflow: "ellipsis" }}>
                {user.name}
              </div>
              <div className="tiny">{user.plan === "pro" ? "Pro plan" : "Free plan"}</div>
            </div>
          </div>
          <LogoutButton />
        </div>
      </aside>

      <div className="main">
        {/* The strip and the page header stay pinned while the page scrolls. */}
        <div className="header-stack">
          {strip && <div className="strip-top">{strip}</div>}
          <header className="topbar">
          <div>
            <h2 className="page-title">{title}</h2>
            {subtitle && <p className="page-sub">{subtitle}</p>}
          </div>
          <div className="row">
            <span className={`badge ${user.plan === "pro" ? "pro" : "free"}`}>
              {user.plan === "pro" ? "PRO" : "FREE"}
            </span>
            {user.role === "admin" && <span className="badge admin">ADMIN</span>}
          </div>
          </header>
        </div>
        <div className="content">{children}</div>
      </div>
    </div>
  );
}
