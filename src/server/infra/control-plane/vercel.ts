import { ControlPlaneError } from "./api";
import type { CreateProject } from "./schemas";

export async function vercelRequest<T>(
  path: string,
  options: { method?: "GET" | "POST" | "PATCH" | "DELETE"; body?: unknown; params?: Record<string, string> } = {},
): Promise<T> {
  const token = process.env.VERCEL_TOKEN;
  const teamId = process.env.VERCEL_TEAM_ID;
  if (!token || !teamId) throw new ControlPlaneError(503, "vercel_unconfigured", "Vercel automation token and team are not configured");
  if (!path.startsWith("/") || path.startsWith("//")) throw new ControlPlaneError(400, "path", "Invalid provider path");
  const url = new URL("https://api.vercel.com" + path);
  url.searchParams.set("teamId", teamId);
  for (const [key, value] of Object.entries(options.params ?? {})) url.searchParams.set(key, value);
  let response: Response;
  try {
    response = await fetch(url, {
      method: options.method ?? "GET",
      headers: {
        Authorization: "Bearer " + token,
        Accept: "application/json",
        ...(options.body === undefined ? {} : { "Content-Type": "application/json" }),
      },
      ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
      cache: "no-store",
      signal: AbortSignal.timeout(15000),
    });
  } catch {
    throw new ControlPlaneError(502, "vercel_network", "Vercel API could not be reached");
  }
  if (!response.ok) {
    const retryAfter = response.headers.get("retry-after") || undefined;
    const status = response.status === 429 ? 429 : response.status === 409 || response.status === 422 ? 409 : response.status === 404 ? 404 : 502;
    const code = status === 429 ? "rate_limit" : status === 409 ? "vercel_conflict" : "vercel_api_error";
    // Never echo upstream response bodies; they may contain secrets or internal account information.
    throw new ControlPlaneError(status, code, "Vercel rejected the request (" + response.status + ")", retryAfter);
  }
  if (response.status === 204) return {} as T;
  try { return await response.json() as T; }
  catch { return {} as T; }
}

export async function createVercelProject(input: CreateProject) {
  const response = await vercelRequest<{ id: string; name: string; link?: { type?: string; repo?: string } }>("/v11/projects", {
    method: "POST",
    body: {
      name: input.name,
      framework: input.framework === "other" ? null : input.framework,
      gitRepository: { type: "github", repo: input.repository },
    },
  });
  return {
    id: response.id,
    name: response.name,
    repository: input.repository,
    linked: Boolean(response.link),
  };
}
