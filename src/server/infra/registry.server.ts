import { db, str, type Row } from "@/server/kit.server";
import { projectCode, uid } from "@/lib/workspace/pure";
import type { LaunchState } from "./control-plane/ledger";

/**
 * The managed-website registry, now stored in the shared Postgres project list
 * (`projects` + `project_infra`) instead of an Upstash Redis hash. So the Team project list and
 * the Infrastructure "Managed websites" panel are the same records.
 */
export type RegistryEntry = LaunchState & { projectId: string; code: string };

const HOSTING = new Set(["vercel", "external", "hybrid"]);
const STATUS = new Set(["running", "partial", "awaiting_dns", "awaiting_origin", "complete"]);

export function rowToEntry(row: Row): RegistryEntry {
  const repo = str(row, "github_repo");
  const vercelId = str(row, "vercel_project_id");
  const hosting = str(row, "hosting");
  const status = str(row, "registry_status");
  return {
    key: str(row, "registry_key") || str(row, "id"),
    projectId: str(row, "id"),
    code: str(row, "code"),
    name: str(row, "name"),
    siteType: (str(row, "site_type") || "html") as LaunchState["siteType"],
    hosting: (HOSTING.has(hosting) ? hosting : "vercel") as LaunchState["hosting"],
    domain: str(row, "domain") || undefined,
    cmsOrigin: str(row, "cms_origin") || undefined,
    status: (STATUS.has(status) ? status : "complete") as LaunchState["status"],
    stage: str(row, "registry_stage") || "linked",
    repo: repo ? { fullName: repo, url: `https://github.com/${repo}` } : undefined,
    project: vercelId ? { id: vercelId, name: str(row, "vercel_project_name") || vercelId, linked: true } : undefined,
    next: str(row, "registry_next") || undefined,
    updatedAt: str(row, "updated_at"),
  };
}

export async function listRegistry(): Promise<RegistryEntry[]> {
  const sql = await db();
  const rows = await sql<Row>`
    select p.id, p.code, p.name, p.github_repo, pi.site_type, pi.hosting, pi.vercel_project_id, pi.vercel_project_name,
           pi.domain, pi.cms_origin, pi.registry_status, pi.registry_stage, pi.registry_next, pi.registry_key, pi.updated_at
    from project_infra pi join projects p on p.id = pi.project_id
    order by pi.updated_at desc
    limit 200`;
  return rows.map(rowToEntry);
}

/**
 * Record a launched or updated website. Finds the project by registry key, then by GitHub repo,
 * and creates a workspace project when none exists yet.
 */
export async function saveRegistryEntry(state: LaunchState, actorId: string): Promise<string> {
  const sql = await db();
  const repo = state.repo?.fullName ?? "";
  let projectId = "";
  const byKey = await sql<Row>`select project_id from project_infra where registry_key = ${state.key} limit 1`;
  if (byKey[0]) projectId = str(byKey[0], "project_id");
  if (!projectId && repo) {
    const byRepo = await sql<Row>`select id from projects where lower(github_repo) = lower(${repo}) limit 1`;
    if (byRepo[0]) projectId = str(byRepo[0], "id");
  }
  if (!projectId) {
    projectId = uid("prj");
    await sql`
      insert into projects (id, code, name, description, owner_id, status, category, github_repo)
      values (${projectId}, ${projectCode(state.name)}, ${state.name}, ${"Created from Infrastructure → Control Plane."}, ${actorId}, ${"active"}, ${"Web"}, ${repo})`;
  } else if (repo) {
    await sql`update projects set github_repo = ${repo}, updated_at = now() where id = ${projectId} and github_repo = ''`;
  }
  await sql`
    insert into project_infra (project_id, site_type, hosting, vercel_project_id, vercel_project_name, domain, cms_origin,
                               registry_status, registry_stage, registry_next, registry_key, updated_by, updated_at)
    values (${projectId}, ${state.siteType}, ${state.hosting}, ${state.project?.id ?? ""}, ${state.project?.name ?? ""}, ${state.domain ?? ""},
            ${state.cmsOrigin ?? ""}, ${state.status}, ${state.stage}, ${state.next ?? ""}, ${state.key}, ${actorId}, now())
    on conflict (project_id) do update set
      site_type = excluded.site_type, hosting = excluded.hosting,
      vercel_project_id = coalesce(nullif(excluded.vercel_project_id, ''), project_infra.vercel_project_id),
      vercel_project_name = coalesce(nullif(excluded.vercel_project_name, ''), project_infra.vercel_project_name),
      domain = coalesce(nullif(excluded.domain, ''), project_infra.domain),
      cms_origin = coalesce(nullif(excluded.cms_origin, ''), project_infra.cms_origin),
      registry_status = excluded.registry_status, registry_stage = excluded.registry_stage,
      registry_next = excluded.registry_next, registry_key = excluded.registry_key,
      updated_by = excluded.updated_by, updated_at = now()`;
  return projectId;
}
