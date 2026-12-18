import { getUser } from "@/server/infra/auth.server";
import { agencyDb } from "./firebase-admin";
import { githubIdsOf } from "@/server/infra/api.server";
import type { AgencyRole } from "@/server/infra/types/agency";

export type Actor = { uid: string; role: AgencyRole; origin: "github" | "firebase" };
/**
 * In the workspace only owners and Super Admins reach Agency OS (the Firebase staff and client
 * portals stay on the old admin app), so every actor here is an admin. The uid matches the admin
 * app's "github_<GitHub id>" so Firestore records written from either app agree; a Super Admin
 * without a linked GitHub account gets "workspace_<user id>".
 */
export async function getActor(): Promise<Actor | null> {
  const user = await getUser();
  if (!user) return null;
  const githubId = (await githubIdsOf(user.id))[0];
  return { uid: githubId ? "github_" + githubId : "workspace_" + user.id, role: "admin", origin: "github" };
}
export async function requireActor(allowed: AgencyRole[]) {
  const actor = await getActor();
  if (!actor) throw Object.assign(new Error("Sign in required"), { status: 401 });
  if (!allowed.includes(actor.role)) throw Object.assign(new Error("Insufficient permissions"), { status: 403 });
  return actor;
}
export async function requireProjectAccess(
  actor: Actor, tenantId: string, projectId: string, roles: AgencyRole[],
) {
  if (actor.role === "admin") return;
  if (!roles.includes(actor.role)) throw Object.assign(new Error("Insufficient permissions"), { status: 403 });
  const db = agencyDb();
  const tenantRef = db.doc("tenants/" + tenantId);
  const [tenant, membership, member] = await Promise.all([
    tenantRef.get(),
    tenantRef.collection("members").doc(actor.uid).get(),
    tenantRef.collection("projects").doc(projectId).collection("members").doc(actor.uid).get(),
  ]);
  if (!tenant.exists || tenant.data()?.active === false ||
      membership.data()?.active !== true || membership.data()?.role !== actor.role ||
      member.data()?.active !== true || member.data()?.role !== actor.role) {
    throw Object.assign(new Error("Project access denied"), { status: 403 });
  }
}
