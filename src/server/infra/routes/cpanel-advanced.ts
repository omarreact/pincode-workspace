import { NextResponse } from "@/server/infra/next-compat.server";
import { getOrigin, getUser } from "@/server/infra/auth.server";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import { advancedOperationSchema, performAdvancedOperation } from "@/server/infra/cpanel/advanced";

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const actor = await getUser();
  if (!actor) return json({ error: "Administrator login required" }, 401);
  try {
    if (request.headers.get("origin") !== getOrigin() || request.headers.get("sec-fetch-site") === "cross-site")
      return json({ error: "Cross-origin operation refused" }, 403);
  } catch { return json({ error: "Application origin unavailable" }, 503); }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return json({ error: "JSON required" }, 415);
  let data: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 100_000) return json({ error: "Request too large" }, 413);
    data = JSON.parse(raw);
  } catch { return json({ error: "Malformed request" }, 400); }
  const parsed = advancedOperationSchema.safeParse(data);
  if (!parsed.success) return json({ error: "Invalid operation fields" }, 400);
  try {
    return json(await performAdvancedOperation(parsed.data, actor.id), 200);
  } catch (error) {
    if (error instanceof ControlPlaneError) return json({ error: error.message, code: error.code }, error.status);
    console.error("[cpanel] Advanced operation failed", { operation: parsed.data.action, actor: actor.id });
    return json({ error: "Provider result unverified; check audit history before retrying" }, 503);
  }
}
