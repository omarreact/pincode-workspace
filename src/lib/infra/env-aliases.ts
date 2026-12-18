/**
 * The admin and team apps used different names for the same keys. The ported admin code reads
 * the admin names; these aliases fill them from the team names (the ones on the Integrations page)
 * when the admin name is not set. A value set under the admin name always wins.
 */
export const ENV_ALIASES: ReadonlyArray<readonly [adminName: string, teamName: string]> = [
  ["GITHUB_PAT", "GITHUB_TOKEN"],
  ["CPANEL_API_HOST", "CPANEL_HOST"],
  ["CPANEL_API_USERNAME", "CPANEL_USER"],
];

// Which admin names were filled by us, per environment object (process.env in the app).
const filledBy = new WeakMap<object, Set<string>>();

/** Fill missing admin names from team names. Returns the names it filled. */
export function applyEnvAliases(env: Record<string, string | undefined>): string[] {
  const out: string[] = [];
  let filled = filledBy.get(env);
  if (!filled) filledBy.set(env, (filled = new Set<string>()));
  for (const [adminName, teamName] of ENV_ALIASES) {
    const own = env[adminName]?.trim();
    if (own && !filled.has(adminName)) continue; // set by the deployment itself
    const source = env[teamName]?.trim();
    if (source) {
      env[adminName] = source;
      filled.add(adminName);
      out.push(adminName);
    } else if (filled.has(adminName)) {
      delete env[adminName];
      filled.delete(adminName);
    }
  }
  return out;
}
