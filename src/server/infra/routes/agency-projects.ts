import { NextResponse } from "@/server/infra/next-compat.server";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { getActor } from "@/server/infra/agency/permissions";
export async function GET(request: Request) {
  const actor = await getActor();
  if (!actor) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const tenantId = new URL(request.url).searchParams.get("tenantId") || "";
  if (!/^[a-z0-9-]{2,48}$/.test(tenantId)) return NextResponse.json({ error: "Invalid tenant" }, { status: 400 });
  const db = agencyDb();
  if (actor.role !== "admin") {
    const member = await db.doc("tenants/" + tenantId + "/members/" + actor.uid).get();
    const tenant = await db.doc("tenants/" + tenantId).get();
    if (!tenant.exists || tenant.data()?.active === false || member.data()?.active !== true || member.data()?.role !== actor.role)
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const projects = await db.collection("tenants/" + tenantId + "/projects").limit(100).get();
  const visible = await Promise.all(projects.docs.map(async doc => {
    if (actor.role === "admin") return doc.data();
    const assignment = await doc.ref.collection("members").doc(actor.uid).get();
    if (assignment.data()?.active !== true || assignment.data()?.role !== actor.role) return null;
    const data = doc.data();
    if (actor.role === "client") return {
      id: doc.id, tenantId, name: data.name, domain: data.domain,
      state: data.state, provisioningStatus: data.provisioningStatus,
      latestDeployment: data.latestDeployment && {
        status: data.latestDeployment.status,
        url: data.latestDeployment.url,
        target: data.latestDeployment.target,
      },
    };
    return data;
  }));
  return NextResponse.json({ projects: visible.filter(Boolean) }, { headers: { "Cache-Control": "no-store" } });
}
