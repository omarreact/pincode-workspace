import { NextResponse } from "@/server/infra/next-compat.server";
import { requireActor } from "@/server/infra/agency/permissions";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
export async function GET(request: Request) {
  const actor = await requireActor(["admin"]).catch(() => null);
  if (!actor) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const id = new URL(request.url).searchParams.get("id") || "";
  if (!/^[0-9a-f-]{36}$/i.test(id)) return NextResponse.json({ error: "Invalid job id" }, { status: 400 });
  try {
  const doc = await agencyDb().collection("provisioningJobs").doc(id).get();
  if (!doc.exists) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const { inputHash: _hash, ...job } = doc.data()!;
  void _hash;
  return NextResponse.json({ job }, { headers: { "Cache-Control": "no-store" } });
  } catch { return NextResponse.json({ error: "Provisioning storage unavailable" }, { status: 503 }); }
}
