import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { getOrigin } from "@/server/infra/auth.server";
import { requireActor, requireProjectAccess } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { vercelRequest } from "@/server/infra/control-plane/vercel";
const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  ref: z.string().min(1).max(200).regex(/^[a-zA-Z0-9._/-]+$/)
    .refine(s => !s.includes("..") && !s.startsWith("-") && !s.startsWith("/")),
}).strict();
export async function POST(request: Request) {
  if (request.headers.get("origin") !== getOrigin()) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const actor = await requireActor(["admin","developer"]).catch(() => null);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (process.env.CONTROL_PLANE_WRITES_ENABLED !== "true")
    return NextResponse.json({ error: "Provider writes disabled" }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: "Invalid preview request" }, { status: 400 });
  const { tenantId, projectId, ref } = parsed.data;
  try { await requireProjectAccess(actor, tenantId, projectId, ["developer"]); }
  catch { return NextResponse.json({ error: "Project not assigned" }, { status: 403 }); }
  const project = await agencyDb().doc("tenants/" + tenantId + "/projects/" + projectId).get();
  const info = project.data();
  if (!info || !info.vercelProjectId || !info.githubRepo || !info.vercelLinked)
    return NextResponse.json({ error: "Git provider linkage is incomplete" }, { status: 409 });
  const [org, repo] = String(info.githubRepo).split("/");
  if (org !== (process.env.GITHUB_OWNER || "omarreact") || !repo)
    return NextResponse.json({ error: "Repository owner is not approved" }, { status: 403 });
  const vercelProject = await vercelRequest<{ link?: { productionBranch?: string } }>(
    "/v9/projects/" + encodeURIComponent(info.vercelProjectId),
  );
  const productionBranch = vercelProject.link?.productionBranch;
  if (!productionBranch) return NextResponse.json({ error: "Production branch cannot be verified; refusing deployment" }, { status: 409 });
  if (ref === productionBranch) return NextResponse.json({ error: "Production branch cannot be deployed by preview endpoint" }, { status: 403 });
  const result = await vercelRequest<{ id: string; url?: string }>("/v13/deployments", {
    method: "POST",
    body: {
      name: info.slug, project: info.vercelProjectId,
      gitSource: { type: "github", org, repo, ref },
      // Omitting target deploys the non-production branch as a Preview by default.
    },
  });
  return NextResponse.json({ id: result.id, url: result.url, status: "QUEUED" }, { status: 202 });
}
