/**
 * Requests that arrive on the old admin address (admin.pincodeit.com) once that domain is added to
 * this project. Pages go to the matching workspace page (307); /api requests are served here.
 * Requests on any other host are untouched. Mapping: src/lib/infra/admin-host.ts.
 */
import { adminHostRedirect, isAdminHost } from "../../src/lib/infra/admin-host";

interface AdminHostEvent {
  url: URL;
  req: { method: string; headers: Headers };
}

export default async function adminHostMiddleware(
  event: AdminHostEvent,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const host = event.req.headers.get("x-forwarded-host") ?? event.req.headers.get("host") ?? event.url.host;
  if (!isAdminHost(host)) return next();
  const target = adminHostRedirect(event.req.method ?? "GET", event.url.pathname, event.url.search);
  if (!target) return next();
  return new Response(null, { status: 307, headers: { location: target, "cache-control": "no-store" } });
}
