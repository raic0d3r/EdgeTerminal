import { AppShell } from "@/components/AppShell";
import { FeaturesTable } from "@/components/FeaturesTable";
import { requireAdmin } from "@/lib/auth";
import { listFeatures } from "@/lib/store";

export const dynamic = "force-dynamic";

export default async function AdminFeaturesPage() {
  const admin = await requireAdmin();
  const features = listFeatures();

  return (
    <AppShell
      user={admin}
      active="features"
      title="Feature access"
      subtitle="Decide what is free, what is paid, and what is off."
    >
      <div className="card">
        <div className="card-head">
          <div>
            <div className="card-title">Feature matrix</div>
            <p className="tiny" style={{ marginTop: 2 }}>
              Free features are open to every active account. Paid features need the Pro plan or a
              per-user grant from the user table. The global switch hides a feature from everyone.
            </p>
          </div>
        </div>
        <FeaturesTable features={features} />
      </div>

      <div className="card">
        <div className="card-title" style={{ marginBottom: 8 }}>
          How access is decided
        </div>
        <ol className="small muted" style={{ margin: 0, paddingLeft: 18, lineHeight: 1.8 }}>
          <li>A feature that is switched off globally is off for every non-admin account.</li>
          <li>A per-user override wins next: Allow or Block.</li>
          <li>Then the tier: Free is open to all, Paid needs the Pro plan.</li>
          <li>Administrators always see the features they switch on, to check the UI.</li>
        </ol>
      </div>
    </AppShell>
  );
}
