import { getActor } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { json, fail, AgencyError } from "@/server/infra/agency/operations-server";

export async function GET() {
  try {
    const actor = await getActor();
    if (!actor) throw new AgencyError(401, "unauthorized", "Sign in required");
    if (actor.role === "admin") return json({ tenants: [{ id: "pincode", name: "PINCODE IT" }] });
    const db = agencyDb();
    const profile = await db.collection("users").doc(actor.uid).get();
    if (profile.data()?.active !== true || profile.data()?.role !== actor.role)
      throw new AgencyError(403, "profile", "Inactive team profile");
    const hints: unknown = profile.data()?.tenantIds;
    const ids = Array.isArray(hints)
      ? [...new Set(hints.filter(x => typeof x === "string" && /^[a-z0-9-]{2,48}$/.test(x)))].slice(0, 50)
      : [];
    const tenants = (await Promise.all(ids.map(async id => {
      const ref = db.collection("tenants").doc(id);
      const [tenant, membership] = await Promise.all([
        ref.get(), ref.collection("members").doc(actor.uid).get(),
      ]);
      if (!tenant.exists || tenant.data()?.active === false ||
          membership.data()?.active !== true || membership.data()?.role !== actor.role) return null;
      return { id, name: String(tenant.data()?.name || id) };
    }))).filter((x): x is { id: string; name: string } => x !== null);
    return json({ tenants });
  } catch (e) { return fail(e); }
}
