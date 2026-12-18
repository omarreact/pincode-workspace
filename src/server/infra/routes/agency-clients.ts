import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { clientMutationSchema } from "@/server/infra/agency/operations-schema";
import { authorize, payload, json, fail, AgencyError, auditRecord, assertRevision, reservedTenant } from "@/server/infra/agency/operations-server";

const query = z.object({
  search: z.string().max(100).default(""),
  page: z.coerce.number().int().min(1).max(25).default(1),
  pageSize: z.coerce.number().int().min(5).max(50).default(20),
});
export async function GET(request: Request) {
  try {
    await authorize(request, ["admin", "project_manager"]);
    const q = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!q.success) throw new AgencyError(400, "query", "Invalid client filters");
    const snap = await agencyDb().collection("tenants").orderBy("createdAt", "desc").limit(500).get();
    const search = q.data.search.trim().toLowerCase();
    const clients = snap.docs.filter(d => d.id !== "pincode").map(d => ({
      id: d.id, name: String(d.data().name || d.id),
      contactEmail: String(d.data().contactEmail || ""), active: d.data().active !== false,
      revision: typeof d.data().revision === "number" ? d.data().revision : 1,
      createdAt: d.data().createdAt || null, sourceLeadId: d.data().sourceLeadId || null,
    })).filter(v => !search || [v.name, v.contactEmail, v.id].some(s => s.toLowerCase().includes(search)));
    const start = (q.data.page - 1) * q.data.pageSize;
    return json({ clients: clients.slice(start, start + q.data.pageSize),
      total: clients.length, capped: snap.size === 500, page: q.data.page, pageSize: q.data.pageSize });
  } catch (e) { return fail(e); }
}
export async function POST(request: Request) {
  try {
    const actor = await authorize(request, ["admin"], true);
    const parsed = clientMutationSchema.safeParse(await payload(request));
    if (!parsed.success) throw new AgencyError(400, "validation", "Invalid organization details");
    const data = parsed.data;
    reservedTenant(data.tenantId);
    const db = agencyDb(), now = Date.now();
    const ref = db.collection("tenants").doc(data.tenantId);
    await db.runTransaction(async tx => {
      const prior = await tx.get(ref);
      if (data.action === "create" && prior.exists)
        throw new AgencyError(409, "duplicate", "Organization already exists");
      if (data.action === "update") {
        if (!prior.exists) throw new AgencyError(404, "missing", "Organization not found");
        assertRevision(prior.data()?.revision ?? 1, data.revision);
        tx.update(ref, { name: data.name, contactEmail: data.contactEmail.toLowerCase(),
          revision: data.revision + 1, updatedAt: now });
      } else {
        tx.create(ref, { id: data.tenantId, name: data.name,
          contactEmail: data.contactEmail.toLowerCase(), revision: 1,
          active: true, createdAt: now, updatedAt: now });
      }
      tx.create(db.collection("agencyAudit").doc(), auditRecord(actor,
        data.action === "create" ? "client.created" : "client.updated", data.tenantId, data.tenantId, now));
    });
    return json({ ok: true, tenantId: data.tenantId }, data.action === "create" ? 201 : 200);
  } catch (e) { return fail(e); }
}
