import { db, str, type Row } from "@/server/kit.server";
import { recordInfra, requireInfra } from "@/server/infra/api.server";
import { vercelRequest } from "@/server/infra/control-plane/vercel";
import { productionState } from "@/lib/infra/monitoring";
import { validateProjectInfra } from "@/lib/infra/project-links";

/**
 * A project's infrastructure links (GitHub repo from `projects`, the rest from `project_infra`)
 * and its live production deploy status from Vercel. Owners and Super Admins only.
 */
export type ProjectInfra = {
  githubRepo: string;
  hosting: string;
  vercelProjectId: string;
  vercelProjectName: string;
  domain: string;
  cpanelAccount: string;
  cpanelDocroot: string;
  updatedAt: string | null;
};
export type DeployStatus =
  | { kind: "none" }
  | { kind: "unavailable"; message: string }
  | { kind: "vercel"; state: string; url: string | null; createdAt: number | null; projectName: string };

type VercelProject = {
  id: string; name: string;
  targets?: { production?: { readyState?: string; url?: string; createdAt?: number } | null } | null;
  latestDeployments?: Array<{ readyState?: string; state?: string; url?: string; createdAt?: number }>;
};

export async function getProjectInfra(projectId: string): Promise<{ links: ProjectInfra; deploy: DeployStatus }> {
  await requireInfra();
  const sql = await db();
  const rows = await sql<Row>`
    select p.github_repo, pi.hosting, pi.vercel_project_id, pi.vercel_project_name, pi.domain,
           pi.cpanel_account, pi.cpanel_docroot, pi.updated_at
    from projects p left join project_infra pi on pi.project_id = p.id
    where p.id = ${projectId} limit 1`;
  const row = rows[0];
  if (!row) throw new Error("Project not found.");
  const links: ProjectInfra = {
    githubRepo: str(row, "github_repo"),
    hosting: str(row, "hosting") || "vercel",
    vercelProjectId: str(row, "vercel_project_id"),
    vercelProjectName: str(row, "vercel_project_name"),
    domain: str(row, "domain"),
    cpanelAccount: str(row, "cpanel_account"),
    cpanelDocroot: str(row, "cpanel_docroot"),
    updatedAt: row.updated_at ? String(row.updated_at) : null,
  };
  const target = links.vercelProjectId || links.vercelProjectName;
  if (!target) return { links, deploy: { kind: "none" } };
  try {
    const project = await vercelRequest<VercelProject>("/v9/projects/" + encodeURIComponent(target));
    const prod = project.targets?.production ?? project.latestDeployments?.[0] ?? null;
    return {
      links,
      deploy: {
        kind: "vercel",
        state: productionState(project) ?? "UNKNOWN",
        url: prod?.url ? "https://" + prod.url : null,
        createdAt: typeof prod?.createdAt === "number" ? prod.createdAt : null,
        projectName: project.name,
      },
    };
  } catch (error) {
    return { links, deploy: { kind: "unavailable", message: error instanceof Error ? error.message : "Vercel status unavailable." } };
  }
}

export async function saveProjectInfra(raw: Record<string, unknown>): Promise<{ ok: true }> {
  const actor = await requireInfra();
  const input = validateProjectInfra(raw);
  const sql = await db();
  const exists = await sql<Row>`select id from projects where id = ${input.projectId} limit 1`;
  if (!exists[0]) throw new Error("Project not found.");
  await sql`
    insert into project_infra (project_id, hosting, vercel_project_id, vercel_project_name, domain, cpanel_account, cpanel_docroot, updated_by, updated_at)
    values (${input.projectId}, ${input.hosting}, ${input.vercelProjectId}, ${input.vercelProjectName}, ${input.domain},
            ${input.cpanelAccount}, ${input.cpanelDocroot}, ${actor.id}, now())
    on conflict (project_id) do update set
      hosting = excluded.hosting, vercel_project_id = excluded.vercel_project_id,
      vercel_project_name = excluded.vercel_project_name, domain = excluded.domain,
      cpanel_account = excluded.cpanel_account, cpanel_docroot = excluded.cpanel_docroot,
      updated_by = excluded.updated_by, updated_at = now()`;
  await recordInfra(actor.id, "project.links", input.projectId,
    `hosting=${input.hosting} vercel=${input.vercelProjectName || input.vercelProjectId || "-"} domain=${input.domain || "-"} cpanel=${input.cpanelAccount || "-"}`,
    input.projectId);
  return { ok: true };
}
