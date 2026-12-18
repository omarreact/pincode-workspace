import { z } from "zod";
import { read } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

const id = z.string().min(2).max(100).regex(/^[A-Za-z0-9][A-Za-z0-9._-]*$/);
export async function GET(request: Request) {
  return read(request, async () => {
    const q = new URL(request.url).searchParams.get("projectId");
    if (q) {
      const projectId = id.parse(q);
      const [project, domains, deployments] = await Promise.all([
        vercelRequest<{ id: string; name: string }>("/v9/projects/" + encodeURIComponent(projectId)),
        vercelRequest<{ domains: Array<{ name: string; verified: boolean }> }>("/v9/projects/" + encodeURIComponent(projectId) + "/domains"),
        vercelRequest<{ deployments: Array<{ uid?: string; id?: string; url: string; state?: string; readyState?: string; created?: number }> }>("/v6/deployments", { params: { projectId, limit: "10" } }),
      ]);
      return {
        project: { id: project.id, name: project.name },
        domains: (domains.domains ?? []).map(d => ({ name: d.name, verified: d.verified })),
        deployments: (deployments.deployments ?? []).map(d => ({ id: d.uid ?? d.id, url: d.url, state: d.state ?? d.readyState, created: d.created })),
      };
    }
    const data = await vercelRequest<{ projects: Array<{ id: string; name: string }> }>("/v9/projects", { params: { limit: "100" } });
    return { projects: (data.projects ?? []).map(p => ({ id: p.id, name: p.name })) };
  });
}
