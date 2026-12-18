import { z } from "zod";
import { mutate, ControlPlaneError } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

const schema = z.object({
  projectId: z.string().regex(/^prj_[A-Za-z0-9]+$/),
  ref: z.string().min(1).max(200).regex(/^[A-Za-z0-9._/-]+$/).refine(x => !x.includes("..") && !x.startsWith("/") && !x.endsWith("/")),
  target: z.enum(["production", "preview"]),
  confirmation: z.literal("DEPLOY"),
}).strict();

export async function POST(request: Request) {
  return mutate(request, schema, async (data) => {
    const project = await vercelRequest<{
      id: string;
      name: string;
      link?: { type?: string; org?: string; repo?: string };
    }>("/v9/projects/" + encodeURIComponent(data.projectId));
    if (project.link?.type !== "github" || !project.link.repo)
      throw new ControlPlaneError(409, "git_link", "Project must have a linked GitHub repository");

    const parts = project.link.repo.split("/");
    const org = parts.length > 1 ? parts[0] : project.link.org;
    const repo = parts.length > 1 ? parts[1] : parts[0];
    if (!org || !repo || !/^[A-Za-z0-9_.-]+$/.test(org) || !/^[A-Za-z0-9_.-]+$/.test(repo))
      throw new ControlPlaneError(409, "git_link", "Project GitHub repository metadata is incomplete");
    const result = await vercelRequest<{ id: string; url?: string; readyState?: string }>("/v13/deployments", {
      method: "POST",
      body: {
        name: project.name, project: project.id,
        gitSource: { type: "github", org, repo, ref: data.ref },
        ...(data.target === "production" ? { target: "production" } : {}),
      },
    });
    return { id: result.id, url: result.url, status: result.readyState ?? "QUEUED", target: data.target };
  }, 202);
}
