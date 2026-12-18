import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { authorize, json, payload, fail, AgencyError } from "@/server/infra/agency/operations-server";

const roles = ["admin", "project_manager", "developer", "designer", "client"] as const;
export async function GET(request: Request) {
  try {
    const actor = await authorize(request, [...roles]);
    const snap = await agencyDb().collection("users").doc(actor.uid)
      .collection("notifications").orderBy("createdAt", "desc").limit(50).get();
    return json({ notifications: snap.docs.map(d => ({ id: d.id, ...d.data() })),
      unread: snap.docs.filter(d => !d.data().readAt).length, capped: snap.size === 50 });
  } catch (e) { return fail(e); }
}
export async function POST(request: Request) {
  try {
    const actor = await authorize(request, [...roles], true);
    const parsed = z.object({ id: z.string().min(4).max(128) }).strict()
      .safeParse(await payload(request));
    if (!parsed.success) throw new AgencyError(400, "validation", "Invalid notification");
    const ref = agencyDb().collection("users").doc(actor.uid).collection("notifications").doc(parsed.data.id);
    const doc = await ref.get();
    if (!doc.exists) throw new AgencyError(404, "missing", "Notification not found");
    await ref.update({ readAt: Date.now() });
    return json({ ok: true });
  } catch (e) { return fail(e); }
}
