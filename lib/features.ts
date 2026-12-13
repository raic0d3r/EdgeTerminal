import { listFeatures, listGrants } from "@/lib/store";
import type { PublicUser } from "@/lib/store";

export type FeatureState = {
  key: string;
  name: string;
  description: string;
  tier: "free" | "pro";
  globallyEnabled: boolean;
  allowed: boolean;
  source: "plan" | "grant" | "blocked" | "disabled";
  override: boolean | null;
};

export type Entitlements = {
  plan: "free" | "pro";
  role: "user" | "admin";
  isAdmin: boolean;
  features: Record<string, FeatureState>;
};

/**
 * Access rule:
 * 1. A feature switched off globally is off for everyone except admins in preview.
 * 2. A per-user grant wins over the plan.
 * 3. Otherwise a free feature is open to all, a pro feature needs the pro plan.
 */
export function getEntitlements(user: PublicUser): Entitlements {
  const features = listFeatures();
  const grants = new Map(listGrants(user.id).map((g) => [g.feature_key, g.enabled === 1]));
  const isAdmin = user.role === "admin";
  const result: Record<string, FeatureState> = {};

  for (const feature of features) {
    const override = grants.has(feature.key) ? grants.get(feature.key)! : null;
    const globallyEnabled = feature.enabled === 1;
    let allowed: boolean;
    let source: FeatureState["source"];

    if (!globallyEnabled) {
      allowed = false;
      source = "disabled";
    } else if (override !== null) {
      allowed = override;
      source = override ? "grant" : "blocked";
    } else if (feature.tier === "free") {
      allowed = true;
      source = "plan";
    } else {
      allowed = user.plan === "pro";
      source = allowed ? "plan" : "blocked";
    }

    if (isAdmin) allowed = globallyEnabled;

    result[feature.key] = {
      key: feature.key,
      name: feature.name,
      description: feature.description,
      tier: feature.tier,
      globallyEnabled,
      allowed,
      source,
      override,
    };
  }

  return { plan: user.plan, role: user.role, isAdmin, features: result };
}

export function can(entitlements: Entitlements, key: string): boolean {
  return entitlements.features[key]?.allowed ?? false;
}
