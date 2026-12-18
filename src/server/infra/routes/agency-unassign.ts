import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { FieldValue } from "firebase-admin/firestore";
import { getOrigin } from "@/server/infra/auth.server";
import { requireActor } from "@/server/infra/agency/permissions";
import { auditRecord, fail } from "@/server/infra/agency/operations-server";
import { agencyDb } from "@/server/infra/agency/firebase-admin";

const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  uid: z.string().min(3).max(128),
}).strict();
export async function POST(request: Request) {
  try {
  if (request.headers.get("origin") !== getOrigin() || request.headers.get("sec-fetch-site") === "cross-site") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const actor = await requireActor(["admin"]).catch(() => null);
  if (!actor) return NextResponse.json({ error: "Administrator required" }, { status: 403 });
  if (process.env.AGENCY_ASSIGNMENTS_ENABLED !== "true")
    return NextResponse.json({ error: "Assignments are disabled" }, { status: 503 });
  let body: unknown;
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") return NextResponse.json({error:"JSON required"},{status:415});
  try { const raw=await request.text();if(raw.length>16000)return NextResponse.json({error:"Payload too large"},{status:413});body = JSON.parse(raw); } catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const p = schema.safeParse(body);
  if (!p.success) return NextResponse.json({ error: "Invalid revocation" }, { status: 400 });
  const { tenantId, projectId, uid } = p.data;
  if (uid === actor.uid) return NextResponse.json({ error: "Cannot revoke own superuser membership" }, { status: 403 });
  const db = agencyDb();
  const project = db.doc("tenants/" + tenantId + "/projects/" + projectId);
  const member = project.collection("members").doc(uid);
  const rooms = [db.collection("rooms").doc(projectId + "_internal"), db.collection("rooms").doc(projectId + "_client")];
  const now = Date.now();
  const status = await db.runTransaction(async tx => {
    const [projectDoc,current,...roomDocs] = await Promise.all([tx.get(project),tx.get(member),...rooms.map(room=>tx.get(room))]);
    if (!projectDoc.exists) return 404;
    if (!current.exists) return 404;
    tx.update(member, { active: false, revokedAt: now });
    roomDocs.forEach((room,index)=>{if(room.exists)tx.update(rooms[index], { participants: FieldValue.arrayRemove(uid) });});
    tx.create(db.collection("agencyAudit").doc(), auditRecord(actor,"project.member_revoked",tenantId,projectId,now));
    return 200;
  });
  if(status===404)return NextResponse.json({error:"Project or membership not found"},{status:404});
  return NextResponse.json({ ok: true });
  } catch(error) { return fail(error); }
}
