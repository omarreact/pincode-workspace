// Agency invitations. The accept page belonged to the Firebase staff/client portals on the old admin app,
// which the owner retired (Dec 2026), so issuing a new invitation now returns 410. Listing and revoking
// pending invitations still work so old links can be cancelled.
import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { emailSchema, projectMemberRoleSchema, tenantIdSchema, uuidSchema } from "@/server/infra/agency/operations-schema";
import { authorize, payload, json, fail, AgencyError, auditRecord } from "@/server/infra/agency/operations-server";

const issue = z.object({ action: z.literal("issue"), tenantId: tenantIdSchema,
  projectId: uuidSchema, email: emailSchema, role: projectMemberRoleSchema }).strict();
const revoke = z.object({ action: z.literal("revoke"), id: uuidSchema }).strict();
const schema = z.discriminatedUnion("action", [issue, revoke]);
export async function GET(request: Request) {
  try {
    await authorize(request, ["admin"]);
    const q = z.object({ tenantId: tenantIdSchema, projectId: uuidSchema }).strict()
      .safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!q.success) throw new AgencyError(400, "query", "Invalid invitation scope");
    const snap = await agencyDb().collection("agencyInvitations").orderBy("createdAt", "desc").limit(200).get();
    const invitations = snap.docs.map(d => {
      const data = d.data();
      return { id: d.id, email: data.email, role: data.role, status: data.status,
        tenantId: data.tenantId, projectId: data.projectId, createdAt: data.createdAt, expiresAt: data.expiresAt };
    }).filter(v => v.tenantId === q.data.tenantId && v.projectId === q.data.projectId);
    return json({ invitations, capped: snap.size === 200 });
  } catch(e) { return fail(e); }
}
export async function POST(request: Request) {
  try {
    const actor = await authorize(request, ["admin"], true);
    if (process.env.AGENCY_ASSIGNMENTS_ENABLED !== "true")
      throw new AgencyError(503, "disabled", "Invitation membership writes are not enabled");
    const parsed = schema.safeParse(await payload(request));
    if (!parsed.success) throw new AgencyError(400, "validation", "Invalid invitation request");
    const data = parsed.data, db = agencyDb(), now = Date.now();
    if (data.action === "issue")
      throw new AgencyError(410, "retired", "New invitations were retired with the old staff and client portals. Add people on the Team page instead.");
    if (data.action === "revoke") {
      const ref = db.collection("agencyInvitations").doc(data.id);
      await db.runTransaction(async tx => {
        const prior = await tx.get(ref);
        if (!prior.exists) throw new AgencyError(404, "missing", "Invitation not found");
        if (prior.data()?.status !== "pending")
          throw new AgencyError(409, "status", "Invitation is not pending");
        tx.update(ref, { status: "revoked", revokedAt: now });
        tx.create(db.collection("agencyAudit").doc(),
          auditRecord(actor, "invitation.revoked", prior.data()!.tenantId, data.id, now));
      });
      return json({ ok: true });
    }
    throw new AgencyError(400, "validation", "Invalid invitation request");
  } catch (e) { return fail(e); }
}

