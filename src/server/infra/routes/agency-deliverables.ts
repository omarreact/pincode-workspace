import { randomUUID } from "node:crypto";
import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { getActor, requireProjectAccess } from "@/server/infra/agency/permissions";
import { agencyBucket, signedDownload, signedUpload } from "@/server/infra/agency/storage";
import { tenantIdSchema, uuidSchema, canPublishDeliverable, canReviewDeliverable } from "@/server/infra/agency/operations-schema";
import { authorize, payload, json, fail, AgencyError, auditRecord } from "@/server/infra/agency/operations-server";

const types = ["application/pdf", "image/jpeg", "image/png", "image/webp",
  "application/zip", "text/plain", "application/vnd.openxmlformats-officedocument.wordprocessingml.document"] as const;
const base = z.object({ tenantId: tenantIdSchema, projectId: uuidSchema });
const prepare = base.extend({
  action: z.literal("prepare"),
  title: z.string().trim().min(3).max(160),
  filename: z.string().trim().min(1).max(180),
  contentType: z.enum(types),
  sizeBytes: z.number().int().min(1).max(50 * 1024 * 1024),
  note: z.string().trim().max(1000).default(""),
  deliverableId: uuidSchema.optional(),
}).strict();
const publish = base.extend({ action: z.literal("publish"), sessionId: uuidSchema }).strict();
const review = base.extend({
  action: z.literal("review"), deliverableId: uuidSchema, versionId: uuidSchema,
  decision: z.enum(["approved", "changes_requested"]),
  comment: z.string().trim().max(1000).default(""),
}).strict();
const mutation = z.discriminatedUnion("action", [prepare, publish, review]);
const list = base.extend({ deliverableId: uuidSchema.optional() });
function refs(tenantId: string, projectId: string) {
  const project = agencyDb().doc("tenants/" + tenantId + "/projects/" + projectId);
  return { project, deliverables: project.collection("deliverables"),
    uploads: project.collection("uploadSessions") };
}
async function verifyMembership(actor: NonNullable<Awaited<ReturnType<typeof getActor>>>, tenantId: string, projectId: string) {
  await requireProjectAccess(actor, tenantId, projectId,
    ["project_manager", "developer", "designer", "client"]);
  const project = await refs(tenantId, projectId).project.get();
  if (!project.exists) throw new AgencyError(404, "project", "Project not found");
  return project;
}

export async function GET(request: Request) {
  try {
    const actor = await authorize(request, ["admin", "project_manager", "developer", "designer", "client"]);
    const parsed = list.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!parsed.success) throw new AgencyError(400, "query", "Invalid project selection");
    const { tenantId, projectId, deliverableId } = parsed.data;
    await verifyMembership(actor, tenantId, projectId);
    const { deliverables } = refs(tenantId, projectId);
    if (deliverableId) {
      const doc = await deliverables.doc(deliverableId).get();
      if (!doc.exists) throw new AgencyError(404, "deliverable", "Deliverable not found");
      const snap = await doc.ref.collection("versions").orderBy("version", "desc").limit(30).get();
      const versions = await Promise.all(snap.docs.map(async d => {
        const v = d.data();
        let downloadUrl: string | null = null;
        try { downloadUrl = await signedDownload(v.objectKey, v.filename); } catch { /* bucket not yet configured */ }
        return { id: d.id, version: v.version, filename: v.filename, sizeBytes: v.sizeBytes,
          uploadedAt: v.uploadedAt, uploadedBy: v.uploadedBy, downloadUrl };
      }));
      return json({ versions, capped: snap.size === 30 });
    }
    const snap = await deliverables.orderBy("updatedAt", "desc").limit(80).get();
    const items = await Promise.all(snap.docs.map(async d => {
      const data = d.data();
      let downloadUrl: string | null = null;
      const versionId = data.currentVersionId as string | undefined;
      const version = versionId ? await d.ref.collection("versions").doc(versionId).get() : null;
      if (version?.exists) {
        try { downloadUrl = await signedDownload(version.data()?.objectKey, version.data()?.filename); }
        catch { /* preserve metadata when a bucket is not configured */ }
      }
      return { id: d.id, title: data.title, note: data.note || "",
        status: data.status, currentVersion: data.currentVersion,
        currentVersionId: versionId, filename: version?.data()?.filename || "",
        sizeBytes: version?.data()?.sizeBytes || 0,
        uploadedBy: data.uploadedBy, updatedAt: data.updatedAt, downloadUrl };
    }));
    return json({ items, capped: snap.size === 80, storageConfigured: Boolean(process.env.FIREBASE_STORAGE_BUCKET) });
  } catch (e) { return fail(e); }
}

export async function POST(request: Request) {
  try {
    const actor = await authorize(request, ["admin", "project_manager", "developer", "designer", "client"], true);
    const parsed = mutation.safeParse(await payload(request));
    if (!parsed.success) throw new AgencyError(400, "validation", "Invalid deliverable request");
    const data = parsed.data;
    const projectDoc = await verifyMembership(actor, data.tenantId, data.projectId);
    const db = agencyDb(), now = Date.now();
    const { project, deliverables, uploads } = refs(data.tenantId, data.projectId);
    if (data.action === "prepare") {
      if (!canPublishDeliverable(actor.role))
        throw new AgencyError(403, "role", "Only assigned staff may upload deliverables");
      // Filenames and storage keys are server-generated; client paths cannot be supplied.
      const filename = data.filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 180);
      if (!filename || filename.startsWith(".")) throw new AgencyError(400, "filename", "Invalid filename");
      if (data.deliverableId && !(await deliverables.doc(data.deliverableId).get()).exists)
        throw new AgencyError(404, "deliverable", "Deliverable to revise was not found");
      const id = randomUUID(), deliverableId = data.deliverableId || randomUUID();
      const objectKey = "agency/" + data.tenantId + "/" + data.projectId + "/" + id + "/" + filename;
      const uploadUrl = await signedUpload(objectKey, data.contentType);
      await uploads.doc(id).create({ id, deliverableId, title: data.title, note: data.note,
        filename, objectKey, contentType: data.contentType, sizeBytes: data.sizeBytes,
        uploadedBy: actor.uid, status: "reserved", createdAt: now, expiresAt: now + 60 * 60 * 1000 });
      return json({ sessionId: id, uploadUrl, expiresInSeconds: 600 }, 201);
    }
    if (data.action === "publish") {
      if (!canPublishDeliverable(actor.role))
        throw new AgencyError(403, "role", "Only assigned staff may publish deliverables");
      const ref = uploads.doc(data.sessionId);
      const reservation = await ref.get();
      const entry = reservation.data();
      if (!entry || entry.status !== "reserved" || entry.uploadedBy !== actor.uid || entry.expiresAt < now)
        throw new AgencyError(409, "reservation", "Upload reservation is unavailable or expired");
      const metadata = (await agencyBucket().file(entry.objectKey).getMetadata())[0];
      if (Number(metadata.size) !== entry.sizeBytes || metadata.contentType !== entry.contentType)
        throw new AgencyError(409, "file", "Uploaded file size or type did not match the reservation");
      const deliverableRef = deliverables.doc(entry.deliverableId);
      const versionId = randomUUID();
      // Read client assignments before starting transaction to avoid read-after-write errors.
      const memberSnap = await project.collection("members").limit(100).get();
      const clientIds = memberSnap.docs.filter(d => d.data().active === true && d.data().role === "client").slice(0, 25).map(d => d.id);
      let version = 1;
      await db.runTransaction(async tx => {
        const [sessionDoc, prior] = await Promise.all([tx.get(ref), tx.get(deliverableRef)]);
        if (sessionDoc.data()?.status !== "reserved") throw new AgencyError(409, "duplicate", "Upload already published");
        version = prior.exists ? (Number(prior.data()?.currentVersion) || 0) + 1 : 1;
        const values = { title: entry.title, note: entry.note,
          status: "pending_review", currentVersion: version, currentVersionId: versionId,
          uploadedBy: actor.uid, updatedAt: now };
        if (prior.exists) tx.update(deliverableRef, values);
        else tx.create(deliverableRef, { id: entry.deliverableId, tenantId: data.tenantId,
          projectId: data.projectId, createdAt: now, ...values });
        tx.create(deliverableRef.collection("versions").doc(versionId), {
          id: versionId, version, objectKey: entry.objectKey, filename: entry.filename,
          contentType: entry.contentType, sizeBytes: entry.sizeBytes, uploadedAt: now,
          uploadedBy: actor.uid,
        });
        tx.update(ref, { status: "published", publishedAt: now });
        tx.create(db.collection("agencyAudit").doc(),
          auditRecord(actor, "deliverable.published", data.tenantId, entry.deliverableId, now));
        for (const uid of clientIds) tx.create(db.collection("users").doc(uid).collection("notifications").doc(), {
          tenantId: data.tenantId, projectId: data.projectId, deliverableId: entry.deliverableId,
          type: "review_requested", createdAt: now, readAt: null });
      });
      return json({ ok: true, deliverableId: entry.deliverableId, versionId, version }, 201);
    }
    if (!canReviewDeliverable(actor.role))
      throw new AgencyError(403, "role", "Only assigned clients may approve versions");
    if (data.decision === "changes_requested" && data.comment.length < 10)
      throw new AgencyError(400, "comment", "Please describe requested changes in at least 10 characters");
    const deliverableRef = deliverables.doc(data.deliverableId);
    await db.runTransaction(async tx => {
      const doc = await tx.get(deliverableRef);
      if (!doc.exists) throw new AgencyError(404, "deliverable", "Deliverable not found");
      const item = doc.data()!;
      if (item.status !== "pending_review" || item.currentVersionId !== data.versionId)
        throw new AgencyError(409, "stale", "This version is no longer awaiting review");
      tx.update(deliverableRef, { status: data.decision,
        reviewedBy: actor.uid, reviewedAt: now, updatedAt: now });
      tx.create(deliverableRef.collection("reviews").doc(), {
        versionId: data.versionId, decision: data.decision, comment: data.comment,
        reviewerId: actor.uid, createdAt: now,
      });
      tx.create(db.collection("agencyAudit").doc(),
        auditRecord(actor, "deliverable." + data.decision, data.tenantId, data.deliverableId, now));
      const staffUid = item.uploadedBy;
      if (staffUid && staffUid !== actor.uid) {
        tx.create(db.collection("users").doc(staffUid).collection("notifications").doc(), {
          tenantId: data.tenantId, projectId: data.projectId, deliverableId: data.deliverableId,
          type: data.decision, createdAt: now, readAt: null,
        });
      }
    });
    return json({ ok: true, status: data.decision, versionId: data.versionId });
  } catch (e) { return fail(e); }
}
