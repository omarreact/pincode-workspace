/** Ported from the admin app (lib/client/api.ts). Browser-side JSON helpers for /api/infra routes. */
export async function requestJson<T = Record<string, unknown>>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(infraPath(path), { cache: "no-store", credentials: "same-origin", ...init });
  const body: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    const message = body && typeof body === "object" && "error" in body && typeof body.error === "string"
      ? body.error : `Request failed (${response.status}). Please try again.`;
    throw new Error(message);
  }
  if (body === null) throw new Error("The server returned an unreadable response. Refresh and try again.");
  return body as T;
}
export function postJson<T = Record<string, unknown>>(path: string, body: unknown): Promise<T> {
  return requestJson<T>(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

/** Admin paths were /api/...; in the workspace the same handlers live under /api/infra/... */
export function infraPath(path: string): string {
  return path.startsWith("/api/") && !path.startsWith("/api/infra/") ? "/api/infra/" + path.slice(5) : path;
}
