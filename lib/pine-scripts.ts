export const PINE_CATEGORY = "Pine scripts";

/** Name to suggest for a script: the title in indicator()/strategy(), else a fallback. */
export function defaultScriptName(source: string): string {
  const match = source.match(/^\s*(?:indicator|strategy|study)\s*\(\s*["']([^"']+)["']/m);
  return match?.[1]?.trim().slice(0, 60) || "Pine script";
}

/** The chart-manifest rows: picker-only entries, so they never auto-add. */
export function toManifestEntries(scripts: { name: string; source: string }[]) {
  return scripts.map((item) => ({
    name: item.name,
    script: item.source,
    language: "pine",
    enabled: false,
    category: PINE_CATEGORY,
  }));
}
