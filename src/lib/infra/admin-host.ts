/**
 * The old admin app's address (admin.pincodeit.com) once it points at this workspace.
 * API calls are served here at the same paths (PinFlix app, pincodeit.com forms, webhooks, cron).
 * Every page request is sent to the matching page on the workspace's own address with a temporary
 * 307, so old bookmarks keep working and the change can be undone at once.
 * Pure function: no environment, no I/O.
 */
export const ADMIN_HOSTS = new Set(["admin.pincodeit.com"]);
export const WORKSPACE_ORIGIN = "https://team.pincodeit.com";

/** Admin page → workspace page. Longest prefix first. Same map as the admin app's PR #30. */
const PAGES: [string, string][] = [
  ["/admin/google-business", "/infra/google-business"],
  ["/admin/agency-os", "/infra/agency-os"],
  ["/hosting/cpanel", "/infra/hosting/cpanel"],
  ["/control-plane", "/infra/control-plane"],
  ["/repositories", "/infra/repositories"],
  ["/ai-tools", "/infra/ai-tools"],
  ["/settings", "/admin/integrations"],
  ["/hosting", "/infra/hosting"],
  ["/pinflix", "/infra/pinflix"],
  ["/vercel", "/infra/vercel"],
  ["/media", "/infra/media"],
  ["/admin", "/infra/agency-os"],
];

export function isAdminHost(host: string | null | undefined): boolean {
  return ADMIN_HOSTS.has((host ?? "").split(",")[0]!.trim().toLowerCase().replace(/:\d+$/, ""));
}

/** Where a request to the admin address goes, or null to serve it here (API routes, other methods). */
export function adminHostRedirect(method: string, pathname: string, search: string): string | null {
  const verb = method.toUpperCase();
  if (verb !== "GET" && verb !== "HEAD") return null;
  if (pathname === "/api" || pathname.startsWith("/api/")) return null;
  if (pathname === "/") return WORKSPACE_ORIGIN + "/infra";
  for (const [from, to] of PAGES) {
    if (pathname === from) return WORKSPACE_ORIGIN + to + (from === "/repositories" ? search : "");
    if (pathname.startsWith(from + "/")) {
      const rest = pathname.slice(from.length);
      if (from === "/repositories" && /^\/[A-Za-z0-9._-]{1,100}$/.test(rest)) return WORKSPACE_ORIGIN + to + rest + search;
      return WORKSPACE_ORIGIN + to;
    }
  }
  // Login, the old Firebase portals and anything else: the workspace home, which asks for sign-in.
  return WORKSPACE_ORIGIN + "/";
}
