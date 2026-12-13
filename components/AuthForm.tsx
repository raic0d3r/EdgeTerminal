"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

export function AuthForm({ mode, seedHint = false }: { mode: "login" | "register"; seedHint?: boolean }) {
  const params = useSearchParams();
  const next = params.get("next");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/auth/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mode === "register" ? { name, email, password } : { email, password }),
      });
      const data = (await res.json()) as { error?: string; role?: string };
      if (!res.ok) {
        setError(data.error ?? "Something went wrong.");
        setBusy(false);
        return;
      }
      const target = data.role === "admin" ? "/admin" : next && next.startsWith("/") ? next : "/dashboard";
      // A full page load makes the browser send the new cookie at once.
      window.location.assign(target);
    } catch {
      setError("Network error. Try again.");
      setBusy(false);
    }
  }

  return (
    <form className="auth-card" onSubmit={submit}>
      <div>
        <h1>{mode === "login" ? "Sign in" : "Create your account"}</h1>
        <p className="muted small" style={{ marginTop: 6 }}>
          {mode === "login"
            ? "Use the email and password of your EdgeTerminal account."
            : "New accounts start on the free plan."}
        </p>
      </div>

      {mode === "register" && (
        <div className="field">
          <label htmlFor="name">Full name</label>
          <input
            id="name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
            required
            minLength={2}
          />
        </div>
      )}

      <div className="field">
        <label htmlFor="email">Email</label>
        <input
          id="email"
          className="input"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />
      </div>

      <div className="field">
        <label htmlFor="password">Password</label>
        <input
          id="password"
          className="input"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          required
          minLength={8}
        />
      </div>

      {error && <div className="form-error">{error}</div>}

      <button className="btn primary" type="submit" disabled={busy}>
        {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
      </button>

      <p className="muted small" style={{ textAlign: "center" }}>
        {mode === "login" ? (
          <>
            No account yet? <Link href="/register" style={{ color: "var(--accent)" }}>Create one</Link>
          </>
        ) : (
          <>
            Already registered? <Link href="/login" style={{ color: "var(--accent)" }}>Sign in</Link>
          </>
        )}
      </p>

      {mode === "login" && seedHint && (
        <div className="hint-box">
          Seeded accounts:
          <br />
          admin@edgeterminal.local / Admin@12345
          <br />
          trader@edgeterminal.local / Trader@12345
        </div>
      )}
    </form>
  );
}
