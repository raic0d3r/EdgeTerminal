import { AppShell } from "@/components/AppShell";
import { ConnectionCheck } from "@/components/ConnectionCheck";
import { requireAdmin } from "@/lib/auth";
import { getTokenStatus, tokenFileLocation } from "@/lib/ctrader/token";

export const dynamic = "force-dynamic";

type PageProps = {
  searchParams: Promise<{ connected?: string; error?: string }>;
};

export default async function ConnectionPage({ searchParams }: PageProps) {
  const admin = await requireAdmin();
  const status = getTokenStatus();
  const params = await searchParams;
  const connected = params.connected === "1";
  const error = params.error;

  return (
    <AppShell
      user={admin}
      active="connection"
      title="cTrader connection"
      subtitle="Check the link to cTrader and the token renewal."
    >
      {connected && (
        <div className="form-ok" style={{ marginBottom: 12 }}>
          cTrader is connected. The token pair is saved and renewal is on.
        </div>
      )}
      {error && (
        <div className="form-error" style={{ marginBottom: 12 }}>
          {error}
        </div>
      )}

      <div className="card" style={{ marginBottom: 12 }}>
        <div className="card-head">
          <div>
            <div className="card-title">Connect cTrader</div>
            <p className="tiny" style={{ marginTop: 2 }}>
              Log in with your cTrader ID and allow this app to read your accounts. The app saves
              the token pair and renews it by itself. No token copying.
            </p>
          </div>
          <a className="btn sm primary" href="/api/ctrader/start">
            Connect cTrader
          </a>
        </div>
        <p className="tiny" style={{ margin: 0 }}>
          The redirect URI below must be listed in your app settings on{" "}
          <span className="code">openapi.ctrader.com/apps</span>, character for character.
        </p>
      </div>

      <ConnectionCheck initialStatus={status} />

      <div className="two-col">
        <div className="card">
          <div className="card-title" style={{ marginBottom: 8 }}>
            Setup
          </div>
          <ol className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.9 }}>
            <li>
              Create an application at <span className="code">openapi.ctrader.com/apps</span> and
              wait until its status is Active.
            </li>
            <li>
              Add <span className="code">{status.redirectUri ?? "https://localhost/api/ctrader/callback"}</span>{" "}
              to the Redirect URIs of that application.
            </li>
            <li>
              Put <span className="code">CTRADER_CLIENT_ID</span>,{" "}
              <span className="code">CTRADER_CLIENT_SECRET</span>,{" "}
              <span className="code">CTRADER_TOKEN_ENCRYPTION_KEY</span> and{" "}
              <span className="code">CTRADER_REDIRECT_URI</span> in <span className="code">.env</span>,
              then restart the server.
            </li>
            <li>Press Connect cTrader, log in and select Allow access.</li>
            <li>Press Test connection. A green list means the chart gets live candles.</li>
          </ol>
        </div>

        <div className="card">
          <div className="card-title" style={{ marginBottom: 8 }}>
            How tokens work
          </div>
          <div className="stack small muted" style={{ lineHeight: 1.7 }}>
            <p>
              The access token lasts about 30 days. The app renews it with the refresh token 5
              minutes before it expires, and again if cTrader rejects a request with a token error.
            </p>
            <p>
              The pair is written to <span className="code">{tokenFileLocation()}</span> with
              owner-only permissions. The file wins over the values in .env, so a renewal survives a
              restart.
            </p>
            <p>
              <span className="code">CTRADER_TOKEN_ENCRYPTION_KEY</span> encrypts that file with
              AES-256-GCM. If you change the key, the old file cannot be read. Delete it and press
              Connect again.
            </p>
            <p>
              An access token without a token file works for 30 days. The Connect flow is the
              normal way, because it also gives the refresh token.
            </p>
            <p className="tiny">Keep this file private. Never commit it.</p>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
