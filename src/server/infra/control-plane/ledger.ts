import { Redis } from "@upstash/redis";
import { ControlPlaneError } from "./api";
import type { SiteType, HostingMode } from "./site-types";

export type LaunchState = {
  key: string;
  name: string;
  siteType: SiteType;
  hosting: HostingMode;
  domain?: string;
  cmsOrigin?: string;
  status: "running" | "partial" | "awaiting_dns" | "awaiting_origin" | "complete";
  stage: string;
  repo?: { fullName: string; url: string };
  project?: { id: string; name: string; linked: boolean };
  domainVerified?: boolean;
  next?: string;
  /** false when no workspace project has this GitHub repo yet; projects are only added by people. */
  workspaceLinked?: boolean;
  updatedAt: string;
};

function storage() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token)
    throw new ControlPlaneError(503, "ledger_unconfigured", "Durable workflow storage must be configured before launching projects");
  return new Redis({ url, token });
}
const keyFor = (id: string) => "control-plane:v1:launch:" + id;

// NX provides atomic idempotency across concurrent serverless function invocations.
export async function claimLaunch(id: string, record: LaunchState) {
  try {
    const result = await storage().set(keyFor(id), record, { nx: true, ex: 86400 });
    return result === "OK";
  } catch {
    throw new ControlPlaneError(503, "ledger_unavailable", "Workflow storage is unavailable; no provider calls were made");
  }
}
export async function getLaunch(id: string): Promise<LaunchState | null> {
  try { return await storage().get<LaunchState>(keyFor(id)); }
  catch { throw new ControlPlaneError(503, "ledger_unavailable", "Workflow storage is unavailable"); }
}
export async function saveLaunch(id: string, record: LaunchState) {
  try { await storage().set(keyFor(id), record, { ex: 86400 }); }
  catch { throw new ControlPlaneError(503, "ledger_unavailable", "Unable to persist workflow progress; review provider state before retrying"); }
}

const catalogKey = "control-plane:v2:project-catalog";

function redisConfigured() {
  return Boolean(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN);
}

/**
 * The project registry now lives in Postgres (see ../registry.server.ts). Redis is still written
 * when it is configured, so the old admin app keeps seeing new entries until it is retired.
 */
export async function saveCatalogEntry(state: LaunchState, actorId = "") {
  const { saveRegistryEntry } = await import("../registry.server");
  try { state.workspaceLinked = Boolean(await saveRegistryEntry(state, actorId)); }
  catch { throw new ControlPlaneError(503, "catalog_unavailable", "Could not save the project in the workspace project list"); }
  if (redisConfigured()) {
    try { await storage().hset(catalogKey, { [state.key]: JSON.stringify(state) }); }
    catch { /* the Postgres record is the source of truth; the legacy copy is best effort */ }
  }
}

/** Entries created by the old admin app that only exist in Redis. Empty when Redis is not configured. */
export async function listLegacyCatalogEntries(): Promise<LaunchState[]> {
  if (!redisConfigured()) return [];
  const entries = await storage().hgetall<Record<string, unknown>>(catalogKey);
  const values: LaunchState[] = [];
  for (const raw of Object.values(entries ?? {})) {
    const value: unknown = typeof raw === "string" ? JSON.parse(raw) : raw;
    if (value && typeof value === "object" && "key" in value && "siteType" in value) values.push(value as LaunchState);
  }
  return values;
}

export async function listCatalogEntries(): Promise<{ projects: LaunchState[]; warning?: string }> {
  const { listRegistry } = await import("../registry.server");
  let projects: LaunchState[];
  try { projects = await listRegistry(); }
  catch { throw new ControlPlaneError(503, "catalog_unavailable", "The workspace project list could not be read"); }
  let warning: string | undefined;
  try {
    const known = new Set(projects.map(p => p.key));
    const repos = new Set(projects.map(p => p.repo?.fullName.toLowerCase()).filter(Boolean));
    for (const legacy of await listLegacyCatalogEntries()) {
      if (known.has(legacy.key) || (legacy.repo && repos.has(legacy.repo.fullName.toLowerCase()))) continue;
      projects.push(legacy);
    }
  } catch {
    warning = "Older entries saved by the previous admin app (in Upstash Redis) could not be read.";
  }
  projects.sort((a, b) => (b.updatedAt || "").localeCompare(a.updatedAt || ""));
  return { projects: projects.slice(0, 200), warning };
}
