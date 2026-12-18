/**
 * Who may use the Infrastructure area (the merged admin Control Center).
 * Pure functions so the rule is unit-tested; the server applies them on every request.
 *
 * Allowed: an active member who is a Super Admin, or whose linked GitHub account id is in
 * GITHUB_ALLOWED_IDS (the same allow-list the old admin app used, so its owner keeps access).
 */
export function parseAllowedGithubIds(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(",")
    .map((id) => id.trim())
    .filter((id) => /^\d+$/.test(id));
}

export function infraAllowed(input: { role: string; status: string; githubIds: string[]; allowList: string[] }): boolean {
  if (input.status !== "active") return false;
  if (input.role === "super_admin") return true;
  return input.githubIds.some((id) => input.allowList.includes(id));
}

/** Same-origin check for state-changing requests (replaces the old admin APP_ORIGIN check). */
export function sameOriginMutation(headers: { origin: string | null; secFetchSite: string | null }, expectedOrigins: string[]): boolean {
  if (headers.secFetchSite === "cross-site" || headers.secFetchSite === "same-site") return false;
  if (!headers.origin) return false;
  return expectedOrigins.includes(headers.origin);
}
