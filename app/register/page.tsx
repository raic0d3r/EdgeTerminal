import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.role === "admin" ? "/admin" : "/dashboard");

  return (
    <div className="auth-shell">
      <aside className="auth-aside">
        <div className="brand">
          <span className="brand-mark">E</span>
          <span>EDGE TERMINAL</span>
        </div>
        <div>
          <h2 style={{ fontSize: 30, lineHeight: 1.15, letterSpacing: "-0.02em" }}>
            Free plan: chart, indicators and watchlist.
          </h2>
          <p className="lead" style={{ marginTop: 14 }}>
            Pro unlocks higher timeframes, the signal engine and trade levels. The administrator can
            also grant a single feature to a single account.
          </p>
        </div>
        <p className="tiny">No trading. Analysis only.</p>
      </aside>
      <main className="auth-main">
        <Suspense fallback={<div className="auth-card muted">Loading…</div>}>
          <AuthForm mode="register" />
        </Suspense>
        <p className="tiny" style={{ position: "absolute", bottom: 20 }}>
          <Link href="/">← Back to home</Link>
        </p>
      </main>
    </div>
  );
}
