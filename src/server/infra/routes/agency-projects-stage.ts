import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { requireProjectAccess } from "@/server/infra/agency/permissions";
import { allowedProjectStages } from "@/server/infra/agency/project-policy";
import { auditRecord, projectMutationActor, payload, fail } from "@/server/infra/agency/operations-server";
import type { ProjectStage } from "@/server/infra/types/agency";
const stages = [
  "Discovery", "UI/UX Design", "In Development", "QA / Staging",
  "Client Review", "Production Deployed", "Maintenance",
] as const;
const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  nextStage: z.enum(stages),
  note: z.string().max(500).optional(),
}).strict();
export async function POST(request: Request) {
  let actor;
  let body: unknown;
  try {
    actor = await projectMutationActor(request, ["admin","project_manager","developer","designer"]);
    body = await payload(request);
  } catch (error) { return fail(error); }
  const p = schema.safeParse(body);
  if (!p.success) return NextResponse.json({ error: "Invalid transition" }, { status: 400 });
  const { tenantId, projectId, nextStage, note } = p.data;
  try { await requireProjectAccess(actor, tenantId, projectId, ["project_manager", "developer", "designer"]); }
  catch { return NextResponse.json({ error: "Project not assigned" }, { status: 403 }); }
  try {
    const db = agencyDb();
    const ref = db.doc("tenants/" + tenantId + "/projects/" + projectId);
    await db.runTransaction(async tx => {
      const doc = await tx.get(ref);
      if (!doc.exists) throw new Error("Missing project");
      const previous = doc.data()?.state as ProjectStage;
      if (!allowedProjectStages(previous, actor.role).includes(nextStage))
        throw new Error("Transition not allowed");
      tx.update(ref, { state: nextStage, updatedAt: Date.now() });
      tx.create(db.collection("agencyAudit").doc(), auditRecord(actor, "project.stage_changed", tenantId, projectId, Date.now()));
      tx.create(db.collection("projectActivity").doc(), {
        tenantId, projectId, action: "stage_changed", actorId: actor.uid,
        previous, next: nextStage, note: note ?? "", at: Date.now(),
      });
    });
    return NextResponse.json({ ok: true, state: nextStage });
  } catch { return NextResponse.json({ error: "Invalid state transition or unavailable project" }, { status: 409 }); }
}
