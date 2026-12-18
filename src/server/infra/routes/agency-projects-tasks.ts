import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { getActor, requireProjectAccess } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { AgencyError, auditRecord, projectMutationActor, fail } from "@/server/infra/agency/operations-server";
import { taskTransitions } from "@/server/infra/agency/operations-schema";

const ids = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
}).strict();
const create = ids.extend({
  action: z.literal("create"),
  title: z.string().trim().min(2).max(160),
  assignedTo: z.string().trim().min(2).max(128).optional(),
  dueAt: z.number().int().min(0).max(4102444800000).optional(),
}).strict();
const update = ids.extend({
  action: z.literal("update"),
  taskId: z.string().min(1).max(128),
  status: z.enum(["todo", "in_progress", "review", "done"]),
  revision: z.number().int().positive(),
}).strict();
const schema = z.discriminatedUnion("action", [create, update]);
function result(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return result({ error: "Unauthorized" }, 401);
  const params = Object.fromEntries(new URL(request.url).searchParams);
  const p = ids.safeParse(params);
  if (!p.success) return result({ error: "Invalid project" }, 400);
  try { await requireProjectAccess(actor, p.data.tenantId, p.data.projectId,
      ["project_manager", "developer", "designer"]); }
  catch { return result({ error: "Forbidden" }, 403); }
  if (actor.role === "client") return result({ error: "Forbidden" }, 403);
  try {
    const docs = await agencyDb().doc("tenants/" + p.data.tenantId + "/projects/" + p.data.projectId)
      .collection("tasks").orderBy("createdAt", "desc").limit(100).get();
    return result({ tasks: docs.docs.map(d => ({ id: d.id, ...d.data(),
      canUpdate: ["admin","project_manager"].includes(actor.role) || d.data().assignedTo === actor.uid,
      revision: typeof d.data().revision === "number" ? d.data().revision : 1 })) });
  } catch { return result({ error: "Tasks temporarily unavailable" }, 503); }
}
export async function POST(request: Request) {
  let actor;
  try { actor = await projectMutationActor(request, ["admin", "project_manager", "developer", "designer"]); }
  catch (error) { return fail(error); }
  let body: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 16000) return result({ error: "Payload too large" }, 413);
    body = JSON.parse(raw);
  } catch { return result({ error: "Invalid JSON" }, 400); }
  const p = schema.safeParse(body);
  if (!p.success) return result({ error: "Invalid task" }, 400);
  const data = p.data;
  try { await requireProjectAccess(actor, data.tenantId, data.projectId,
      ["project_manager", "developer", "designer"]); }
  catch { return result({ error: "Project not assigned" }, 403); }
  try {
  const db = agencyDb();
  const project = db.doc("tenants/" + data.tenantId + "/projects/" + data.projectId);
  const tasks = project.collection("tasks");
  const now = Date.now();
    if (data.action === "create") {
      if (!["admin", "project_manager"].includes(actor.role))
        return result({ error: "Only administrators or project managers may create tasks" }, 403);
      const taskRef = tasks.doc();
      await db.runTransaction(async tx => {
        const projectDoc = await tx.get(project);
        if (!projectDoc.exists) throw new AgencyError(404, "missing", "Project not found");
        if (data.assignedTo) {
          const membership = await tx.get(project.collection("members").doc(data.assignedTo));
          if (!membership.exists || membership.data()?.active !== true ||
              !["project_manager","developer","designer"].includes(membership.data()?.role)) {
            throw new AgencyError(409, "assignee", "Assignee must be an active staff project member");
          }
        }
        tx.create(taskRef, { title: data.title, assignedTo: data.assignedTo || null,
          dueAt: data.dueAt || null, status: "todo", revision: 1,
          createdBy: actor.uid, createdAt: now, updatedAt: now });
        tx.create(db.collection("agencyAudit").doc(),
          auditRecord(actor, "task.created", data.tenantId, taskRef.id, now));
        if (data.assignedTo && data.assignedTo !== actor.uid)
          tx.create(db.collection("users").doc(data.assignedTo).collection("notifications").doc(), {
            tenantId: data.tenantId, projectId: data.projectId, taskId: taskRef.id,
            type: "task_assigned", createdAt: now, readAt: null });
      });
      return result({ id: taskRef.id, ok: true, revision: 1 }, 201);
    }
    const item = tasks.doc(data.taskId);
    let nextRevision = data.revision + 1;
    await db.runTransaction(async tx => {
      const existing = await tx.get(item);
      if (!existing.exists) throw new AgencyError(404, "missing", "Task not found");
      const prior = existing.data()!;
      if (!["admin","project_manager"].includes(actor.role) && prior.assignedTo !== actor.uid)
        throw new AgencyError(403, "assignee", "Task not assigned to you");
      const revision = typeof prior.revision === "number" ? prior.revision : 1;
      if (revision !== data.revision)
        throw new AgencyError(409, "conflict", "Task changed. Refresh its status before retrying.");
      const from = prior.status as keyof typeof taskTransitions;
      const allowed: readonly string[] = taskTransitions[from] || [];
      if (!allowed.includes(data.status))
        throw new AgencyError(409, "transition", "Task status transition is not allowed");
      nextRevision = revision + 1;
      tx.update(item, { status: data.status, revision: nextRevision, updatedAt: now });
      tx.create(db.collection("agencyAudit").doc(),
        auditRecord(actor, "task.status_changed", data.tenantId, data.taskId, now));
    });
    return result({ ok: true, status: data.status, revision: nextRevision });
  } catch (e) {
    if (e instanceof AgencyError) return result({ error: e.message }, e.status);
    return result({ error: "Task operation temporarily unavailable" }, 503);
  }
}
