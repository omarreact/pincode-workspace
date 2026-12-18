import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { getActor, requireProjectAccess } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { projectMutationActor, payload, fail, json } from "@/server/infra/agency/operations-server";
const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  name: z.string().min(1).max(150),
  url: z.url().max(1000),
}).strict();
export async function POST(request: Request) {
  let actor;
  let body: unknown;
  try { actor = await projectMutationActor(request, ["admin", "designer"]); body = await payload(request); }
  catch (error) { return fail(error); }
  const p = schema.safeParse(body);
  if (!p.success) return NextResponse.json({ error: "Invalid design asset" }, { status: 400 });
  const { tenantId, projectId, url, name } = p.data;
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.username || parsed.password || parsed.port || !["figma.com","www.figma.com"].includes(parsed.hostname))
    return NextResponse.json({ error: "Only HTTPS Figma links are allowed" }, { status: 400 });
  try { await requireProjectAccess(actor, tenantId, projectId, ["designer"]); }
  catch { return NextResponse.json({ error: "Project not assigned" }, { status: 403 }); }
  try {
  const project = agencyDb().doc("tenants/" + tenantId + "/projects/" + projectId);
  if (!(await project.get()).exists) return NextResponse.json({ error: "Project not found" }, { status: 404 });
  const record = await project.collection("figmaAssets").add({ name, url, addedBy: actor.uid, addedAt: Date.now() });
  return NextResponse.json({ id: record.id, name, url }, { status: 201 });
  } catch (error) { return fail(error); }
}

export async function GET(request: Request) {
  try {
    const actor = await getActor();
    if (!actor) return json({ error: "Please sign in" }, 401);
    const ids = schema.pick({ tenantId: true, projectId: true }).safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!ids.success) return json({ error: "Invalid project" }, 400);
    await requireProjectAccess(actor, ids.data.tenantId, ids.data.projectId, ["project_manager", "developer", "designer"]);
    const assets = await agencyDb().doc(`tenants/${ids.data.tenantId}/projects/${ids.data.projectId}`).collection("figmaAssets").orderBy("addedAt", "desc").limit(100).get();
    return json({ assets: assets.docs.map(doc => ({ id: doc.id, name: doc.data().name, url: doc.data().url, addedAt: doc.data().addedAt })) });
  } catch (error) {
    if (error && typeof error === "object" && "status" in error && error.status === 403) return json({ error: "Project access denied" }, 403);
    return fail(error);
  }
}
