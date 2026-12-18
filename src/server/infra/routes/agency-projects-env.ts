import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { getOrigin } from "@/server/infra/auth.server";
import { requireActor, requireProjectAccess } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { vercelRequest } from "@/server/infra/control-plane/vercel";
const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  key: z.string().regex(/^[A-Z_a-z][A-Z_a-z0-9]*$/),
  value: z.string().min(1).max(10000),
  target: z.literal("preview"),
}).strict();
export async function POST(request: Request) {
  if (request.headers.get("origin") !== getOrigin())
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const actor = await requireActor(["admin","developer"]).catch(() => null);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  if (process.env.CONTROL_PLANE_WRITES_ENABLED !== "true")
    return NextResponse.json({ error: "Provider writes are disabled" }, { status: 503 });
  let body: unknown;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const p = schema.safeParse(body);
  if (!p.success) return NextResponse.json({ error: "Preview environment configuration required" }, { status: 400 });
  const data = p.data;
  try { await requireProjectAccess(actor, data.tenantId, data.projectId, ["developer"]); }
  catch { return NextResponse.json({ error: "Project not assigned" }, { status: 403 }); }
  const project = await agencyDb().doc("tenants/" + data.tenantId + "/projects/" + data.projectId).get();
  const vercelId = project.data()?.vercelProjectId;
  if (!vercelId || !/^prj_[\w]+$/.test(vercelId))
    return NextResponse.json({ error: "Project not connected to Vercel" }, { status: 409 });
  // Only preview; never grant team members arbitrary project IDs or production targets.
  await vercelRequest("/v10/projects/" + encodeURIComponent(vercelId) + "/env", {
    method: "POST", params: { upsert: "true" },
    body: { key: data.key, value: data.value, target: ["preview"], type: "encrypted" },
  });
  return NextResponse.json({ ok: true, target: "preview", key: data.key });
}
