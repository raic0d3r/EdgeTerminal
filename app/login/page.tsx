import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { AuthForm } from "@/components/AuthForm";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function LoginPage() {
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
            One terminal for price, structure and risk.
          </h2>
          <p className="lead" style={{ marginTop: 14 }}>
            Your cTrader candles, a weighted signal engine and a permission system that the
            administrator controls.
          </p>
        </div>
        <p className="tiny">cTrader Open API · demo mode without keys</p>
      </aside>
      <main className="auth-main">
        <Suspense fallback={<div className="auth-card muted">Loading…</div>}>
          <AuthForm mode="login" seedHint={process.env.NODE_ENV !== "production"} />
        </Suspense>
        <p className="tiny" style={{ position: "absolute", bottom: 20 }}>
          <Link href="/">← Back to home</Link>
        </p>
      </main>
    </div>
  );
}
