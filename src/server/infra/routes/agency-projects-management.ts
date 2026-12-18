import { randomUUID } from "node:crypto";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { projectRecordSchema } from "@/server/infra/agency/operations-schema";
import { authorize, payload, json, fail, AgencyError, auditRecord } from "@/server/infra/agency/operations-server";

export async function POST(request: Request) {
  try {
    const actor = await authorize(request, ["admin"], true);
    const parsed = projectRecordSchema.safeParse(await payload(request));
    if (!parsed.success) throw new AgencyError(400, "validation", "Invalid project details");
    const data = parsed.data;
    const db = agencyDb(), now = Date.now(), id = randomUUID();
    const tenantRef = db.collection("tenants").doc(data.tenantId);
    const slugRef = tenantRef.collection("projectNames").doc(data.slug);
    const projectRef = tenantRef.collection("projects").doc(id);
    await db.runTransaction(async tx => {
      const [tenant, slug] = await Promise.all([tx.get(tenantRef), tx.get(slugRef)]);
      if (!tenant.exists || tenant.data()?.active === false)
        throw new AgencyError(404, "tenant", "Active client organization not found");
      if (slug.exists) throw new AgencyError(409, "duplicate", "Project slug already reserved");
      tx.create(slugRef, { projectId: id, createdAt: now });
      tx.create(projectRef, {
        id, tenantId: data.tenantId, name: data.name, slug: data.slug,
        description: data.description, domain: data.domain,
        state: "Discovery", provisioningStatus: "needs_attention",
        ownerId: actor.uid, createdAt: now, updatedAt: now,
      });
      // Room identity is project-specific and inherits existing Firestore rules.
      tx.create(db.collection("rooms").doc(id + "_internal"), {
        id: id + "_internal", tenantId: data.tenantId, projectId: id,
        type: "internal", name: "Internal", participants: [actor.uid], createdAt: now,
      });
      tx.create(db.collection("rooms").doc(id + "_client"), {
        id: id + "_client", tenantId: data.tenantId, projectId: id,
        type: "client", name: "Client collaboration", participants: [actor.uid], createdAt: now,
      });
      tx.create(db.collection("agencyAudit").doc(),
        auditRecord(actor, "project.created", data.tenantId, id, now));
    });
    return json({ ok: true, id, tenantId: data.tenantId, state: "Discovery" }, 201);
  } catch (e) { return fail(e); }
}
