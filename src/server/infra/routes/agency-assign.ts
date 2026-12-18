import { NextResponse } from "@/server/infra/next-compat.server";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";
import { getOrigin } from "@/server/infra/auth.server";
import { requireActor } from "@/server/infra/agency/permissions";
import { agencyAuth, agencyDb } from "@/server/infra/agency/firebase-admin";

const schema = z.object({
  tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/),
  projectId: z.string().uuid(),
  email: z.email(),
  role: z.enum(["developer", "designer", "client"]),
}).strict();

export async function POST(request: Request) {
  if (request.headers.get("origin") !== getOrigin())
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const admin = await requireActor(["admin"]).catch(() => null);
  if (!admin) return NextResponse.json({ error: "Admin required" }, { status: 403 });
  if (process.env.AGENCY_ASSIGNMENTS_ENABLED !== "true")
    return NextResponse.json({ error: "Assignments are disabled" }, { status: 503 });
  let input: unknown;
  try { input = await request.json(); }
  catch { return NextResponse.json({ error: "Invalid JSON" }, { status: 400 }); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return NextResponse.json({ error: "Invalid assignment" }, { status: 400 });
  const { tenantId, projectId, email, role } = parsed.data;
  try {
    const account = await agencyAuth().getUserByEmail(email);
    if (account.disabled) return NextResponse.json({ error: "Account disabled" }, { status: 403 });
    const db = agencyDb();
    const project = db.doc("tenants/" + tenantId + "/projects/" + projectId);
    if (!(await project.get()).exists) return NextResponse.json({ error: "Unknown project" }, { status: 404 });
    const userRef = db.collection("users").doc(account.uid);
    const old = await userRef.get();
    if (old.exists && old.data()?.role && old.data()?.role !== role)
      return NextResponse.json({ error: "Cross-role assignment requires a separate account or explicit role migration" }, { status: 409 });
    const now = Date.now();
    const batch = db.batch();
    batch.set(userRef, { id: account.uid, name: account.displayName || email.split("@")[0],
      email, role, active: true, tenantIds: FieldValue.arrayUnion(tenantId), createdAt: old.data()?.createdAt || now, updatedAt: now }, { merge: true });
    batch.set(db.doc("tenants/" + tenantId + "/members/" + account.uid), {
      uid: account.uid, role, active: true, addedAt: now,
    }, { merge: true });
    batch.set(project.collection("members").doc(account.uid), { uid: account.uid, role, active: true, assignedAt: now });
    const internal = db.collection("rooms").doc(projectId + "_internal");
    const client = db.collection("rooms").doc(projectId + "_client");
    // Room participants are server-owned; only assigned developers/designers join internal.
    const roomRef = role === "client" ? client : internal;
    const clientRoom = await client.get();
    const internalRoom = await internal.get();
    if (!clientRoom.exists || !internalRoom.exists)
      return NextResponse.json({ error: "Project chat rooms are not initialized" }, { status: 409 });
    const members = role === "client"
      ? [client]
      : [roomRef, client];
    for (const ref of members) batch.update(ref, { participants: FieldValue.arrayUnion(account.uid) });
    await batch.commit();
    return NextResponse.json({ ok: true, uid: account.uid, role, projectId });
  } catch {
    return NextResponse.json({ error: "Unable to assign user. Verify the Firebase user exists." }, { status: 503 });
  }
}
