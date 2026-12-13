/**
 * Shown when an admin turned a module off, or when the plan does not include it.
 * The card keeps the layout in place and tells the user who can open it.
 */
export function FeatureLock({
  title,
  tier,
  disabled,
}: {
  title: string;
  tier: "free" | "pro";
  disabled?: boolean;
}) {
  return (
    <section className="card feature-lock">
      <div className="card-head" style={{ marginBottom: 6 }}>
        <div>
          <div className="card-title">{title}</div>
          <p className="liq-sub">
            {disabled
              ? "The administrator turned this module off for all users."
              : `This module needs the ${tier === "pro" ? "Pro plan" : "administrator's access"}.`}
          </p>
        </div>
        <span className={`badge ${disabled ? "sell" : tier === "pro" ? "pro" : "neutral"}`}>
          {disabled ? "OFF" : tier === "pro" ? "PRO" : "LOCKED"}
        </span>
      </div>
      <p className="liq-text">Ask the administrator for access to this module.</p>
    </section>
  );
}
