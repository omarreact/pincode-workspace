import { randomUUID } from "node:crypto";
import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { authorize, payload, json, fail, AgencyError, auditRecord, assertRevision, reservedTenant } from "@/server/infra/agency/operations-server";
import { leadMutationSchema, leadStatusSchema } from "@/server/infra/agency/operations-schema";

const listSchema = z.object({
  status: leadStatusSchema.optional(),
  search: z.string().max(100).default(""),
  page: z.coerce.number().int().min(1).max(25).default(1),
  pageSize: z.coerce.number().int().min(5).max(50).default(20),
});
export async function GET(request: Request) {
  try {
    await authorize(request, ["admin", "project_manager"]);
    const q = listSchema.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!q.success) throw new AgencyError(400, "query", "Invalid lead filters");
    const snapshot = await agencyDb().collection("agencyLeads").orderBy("createdAt", "desc").limit(500).get();
    const search = q.data.search.trim().toLowerCase();
    const matches = snapshot.docs.map(d => ({ id: d.id, ...d.data() })).filter(v => {
      const lead = v as { status?: string; name?: string; email?: string; company?: string; phone?: string; whatsapp?: string; service?: string };
      return (!q.data.status || lead.status === q.data.status) &&
        (!search || [lead.name, lead.email, lead.company, lead.phone, lead.whatsapp, lead.service].some(s => String(s || "").toLowerCase().includes(search)));
    });
    const start = (q.data.page - 1) * q.data.pageSize;
    return json({ leads: matches.slice(start, start + q.data.pageSize),
      total: matches.length, page: q.data.page, pageSize: q.data.pageSize,
      capped: snapshot.size === 500 });
  } catch (e) { return fail(e); }
}
export async function POST(request: Request) {
  try {
    const actor = await authorize(request, ["admin", "project_manager"], true);
    const parsed = leadMutationSchema.safeParse(await payload(request));
    if (!parsed.success) throw new AgencyError(400, "validation", "Invalid lead details");
    const data = parsed.data;
    const db = agencyDb(), now = Date.now();
    const audit = db.collection("agencyAudit").doc();
    if (data.action === "create") {
      const id = randomUUID();
      const doc = db.collection("agencyLeads").doc(id);
      const batch = db.batch();
      const lead = { id, name: data.name, email: data.email.toLowerCase(), company: data.company,
        source: data.source, notes: data.notes, status: "new", revision: 1,
        createdAt: now, updatedAt: now, createdBy: actor.uid };
      batch.create(doc, lead);
      batch.create(audit, auditRecord(actor, "lead.created", "pincode", id, now));
      await batch.commit();
      return json({ lead }, 201);
    }
    const ref = db.collection("agencyLeads").doc(data.id);
    let result: Record<string, unknown> = {};
    await db.runTransaction(async tx => {
      const existing = await tx.get(ref);
      if (!existing.exists) throw new AgencyError(404, "missing", "Lead not found");
      const lead = existing.data()!;
      assertRevision(lead.revision, data.revision);
      if (data.action === "update") {
        if (lead.clientTenantId) throw new AgencyError(409, "converted", "Converted leads are read-only");
        const patch = { status: data.status, notes: data.notes ?? lead.notes,
          revision: data.revision + 1, updatedAt: now };
        tx.update(ref, patch);
        tx.create(audit, auditRecord(actor, "lead.updated", "pincode", data.id, now));
        result = { id: data.id, ...patch };
        return;
      }
      if (!["qualified", "proposal", "won"].includes(lead.status))
        throw new AgencyError(409, "lead_stage", "Qualify this lead before conversion");
      reservedTenant(data.tenantId);
      const tenantRef = db.collection("tenants").doc(data.tenantId);
      const tenant = await tx.get(tenantRef);
      if (tenant.exists) throw new AgencyError(409, "duplicate", "Organization slug is already in use");
      tx.create(tenantRef, {
        id: data.tenantId, name: data.clientName, contactEmail: lead.email,
        active: true, revision: 1, sourceLeadId: data.id, createdAt: now, updatedAt: now,
      });
      tx.update(ref, { status: "won", clientTenantId: data.tenantId, updatedAt: now,
        revision: data.revision + 1 });
      tx.create(audit, auditRecord(actor, "lead.converted", data.tenantId, data.id, now));
      result = { id: data.id, tenantId: data.tenantId, status: "won", revision: data.revision + 1 };
    });
    return json(result);
  } catch (e) { return fail(e); }
}

