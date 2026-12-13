import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

const BARS = [38, 52, 44, 61, 55, 72, 64, 80, 71, 88, 79, 96, 86, 92, 84, 100];

export default async function Home() {
  const user = await getCurrentUser();

  return (
    <div>
      <nav className="public-nav wrap">
        <div className="brand">
          <span className="brand-mark">E</span>
          <span>EDGE TERMINAL</span>
        </div>
        <div className="row">
          {user ? (
            <Link className="btn primary" href={user.role === "admin" ? "/admin" : "/dashboard"}>
              Open terminal
            </Link>
          ) : (
            <>
              <Link className="btn ghost" href="/login">
                Sign in
              </Link>
              <Link className="btn primary" href="/register">
                Create account
              </Link>
            </>
          )}
        </div>
      </nav>

      <main className="wrap">
        <section className="hero">
          <div>
            <span className="eyebrow">
              <span className="dot" /> cTrader Open API · market analysis
            </span>
            <h1>
              Read the market in <span>one terminal</span>.
            </h1>
            <p className="lead">
              Live candles from your cTrader account, a weighted multi-indicator analyser, and an
              admin console that controls who sees what. Free features for everyone, paid features
              per user.
            </p>
            <div className="cta-row">
              <Link className="btn primary" href={user ? "/dashboard" : "/register"}>
                {user ? "Go to dashboard" : "Start free"}
              </Link>
              <Link className="btn" href="/login">
                Sign in
              </Link>
            </div>
            <div className="legend" style={{ marginTop: 22 }}>
              <span>
                <i style={{ background: "var(--accent)" }} /> Live chart
              </span>
              <span>
                <i style={{ background: "var(--buy)" }} /> Weighted bias
              </span>
              <span>
                <i style={{ background: "var(--violet)" }} /> Admin grants
              </span>
            </div>
          </div>

          <div className="hero-card">
            <div className="row between">
              <span className="tiny">EUR/USD · H1</span>
              <span className="badge live">SIGNAL ENGINE</span>
            </div>
            <div className="hero-bars" aria-hidden="true">
              {BARS.map((h, i) => (
                <i key={i} style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="row between">
              <div>
                <div className="tiny">Bias</div>
                <div className="num" style={{ color: "var(--buy)", fontSize: 16 }}>
                  BUY · 0.42
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="tiny">Confidence</div>
                <div className="num" style={{ fontSize: 16 }}>
                  78%
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div className="tiny">ATR</div>
                <div className="num" style={{ fontSize: 16 }}>
                  0.0012
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="feature-grid">
          <article className="feature-card">
            <h3>Chart first</h3>
            <p>
              Candles, volume and EMA overlays load before anything else. Change symbol and
              timeframe without leaving the page.
            </p>
          </article>
          <article className="feature-card">
            <h3>Accurate analyser</h3>
            <p>
              RSI, MACD, ATR, ADX, Bollinger and pivots are computed with the standard formulas,
              then combined into one weighted score.
            </p>
          </article>
          <article className="feature-card">
            <h3>Access control</h3>
            <p>
              The admin sets each feature to free or paid, and can grant or block it for a single
              user. Every change is logged.
            </p>
          </article>
        </section>
      </main>
    </div>
  );
}
