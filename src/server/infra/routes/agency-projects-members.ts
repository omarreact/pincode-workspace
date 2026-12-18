import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { getActor } from "@/server/infra/agency/permissions";
import { json, fail } from "@/server/infra/agency/operations-server";
const query = z.object({ tenantId: z.string().regex(/^[a-z0-9-]{2,48}$/), projectId: z.string().uuid() }).strict();
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return json({ error: "Please sign in" }, 401);
  if (actor.role !== "admin") return json({ error: "Administrator required" }, 403);
  const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
  if (!parsed.success) return json({ error: "Invalid project" }, 400);
  try {
    const project = agencyDb().doc(`tenants/${parsed.data.tenantId}/projects/${parsed.data.projectId}`);
    if (!(await project.get()).exists) return json({ error: "Project not found" }, 404);
    const members = await project.collection("members").limit(100).get();
    return json({ members: members.docs.map(doc => ({ uid: doc.id, role: doc.data().role, active: doc.data().active === true })), capped: members.size === 100 });
  } catch (error) { return fail(error); }
}
