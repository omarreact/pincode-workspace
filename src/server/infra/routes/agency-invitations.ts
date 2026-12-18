import { createHash, randomBytes, randomUUID } from "node:crypto";
import { z } from "zod";
import { agencyAuth, agencyDb } from "@/server/infra/agency/firebase-admin";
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
    const [tenant, project] = await Promise.all([
      db.collection("tenants").doc(data.tenantId).get(),
      db.doc("tenants/" + data.tenantId + "/projects/" + data.projectId).get(),
    ]);
    if (!tenant.exists || tenant.data()?.active === false || !project.exists)
      throw new AgencyError(404, "project", "Active organization/project not found");
    let account;
    try { account = await agencyAuth().getUserByEmail(data.email.toLowerCase()); }
    catch { throw new AgencyError(404, "account", "Create and verify the Firebase Auth account before inviting"); }
    if (account.disabled) throw new AgencyError(403, "account", "Firebase account is disabled");
    const existingProfile = await db.collection("users").doc(account.uid).get();
    if (existingProfile.exists && existingProfile.data()?.role && existingProfile.data()?.role !== data.role)
      throw new AgencyError(409, "role", "Existing agency role conflicts with invitation role");
    const token = randomBytes(32).toString("hex"), id = randomUUID();
    const tokenHash = createHash("sha256").update(token).digest("hex");
    const nowPlus48h = now + 48 * 60 * 60 * 1000;
    const ref = db.collection("agencyInvitations").doc(id);
    const batch = db.batch();
    batch.create(ref, { id, tokenHash, uid: account.uid, email: data.email.toLowerCase(),
      role: data.role, tenantId: data.tenantId, projectId: data.projectId,
      status: "pending", createdAt: now, expiresAt: nowPlus48h, createdBy: actor.uid });
    batch.create(db.collection("agencyAudit").doc(),
      auditRecord(actor, "invitation.issued", data.tenantId, id, now));
    await batch.commit();
    // Fragment is not sent to the web server in browser HTTP requests. Never log this URL.
    return json({ id, inviteUrl: legacyAdminOrigin() + "/invite#token=" + id + "." + token,
      expiresAt: nowPlus48h, delivery: "manual_secure_share" }, 201);
  } catch (e) { return fail(e); }
}

/** The invitation page is part of the Firebase portals that stay on the old admin app. */
function legacyAdminOrigin() {
  const value = process.env.LEGACY_ADMIN_ORIGIN?.trim() || "https://admin.pincodeit.com";
  try { return new URL(value).origin; } catch { return "https://admin.pincodeit.com"; }
}
