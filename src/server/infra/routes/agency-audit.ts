import { z } from "zod";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { authorize, json, fail, AgencyError } from "@/server/infra/agency/operations-server";

export async function GET(request: Request) {
  try {
    await authorize(request, ["admin"]);
    const query = z.object({ tenantId: z.string().max(48).optional() }).strict()
      .safeParse(Object.fromEntries(new URL(request.url).searchParams));
    if (!query.success) throw new AgencyError(400, "query", "Invalid audit filter");
    const snap = await agencyDb().collection("agencyAudit").orderBy("at", "desc").limit(200).get();
    const events = snap.docs.map(d => ({ id: d.id, ...d.data() } as { id: string; tenantId?: string; action?: string; at?: number }))
      .filter(d => !query.data.tenantId || d.tenantId === query.data.tenantId);
    return json({ events, capped: snap.size === 200 });
  } catch (e) { return fail(e); }
}
