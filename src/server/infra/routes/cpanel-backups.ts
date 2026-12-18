import { getOrigin, getUser } from "@/server/infra/auth.server";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import { startFullCpanelBackup } from "@/server/infra/cpanel/service";
import { NextResponse } from "@/server/infra/next-compat.server";

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}
export async function POST(request: Request) {
  const actor = await getUser();
  if (!actor) return json({ error: "Administrator login required" }, 401);
  try {
    if (request.headers.get("origin") !== getOrigin() ||
        request.headers.get("sec-fetch-site") === "cross-site")
      return json({ error: "Cross-origin backup creation denied" }, 403);
  } catch { return json({ error: "Application origin unavailable" }, 503); }
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return json({ error: "JSON request required" }, 415);
  let parsed: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 600) return json({ error: "Request too large" }, 413);
    parsed = JSON.parse(raw);
  } catch { return json({ error: "Invalid JSON" }, 400); }
  const confirmation = (parsed && typeof parsed === "object" && "confirmation" in parsed)
    ? (parsed as { confirmation: unknown }).confirmation : null;
  if (typeof confirmation !== "string") return json({ error: "Confirmation is required" }, 400);
  try { return json(await startFullCpanelBackup(actor.id, confirmation), 202); }
  catch(error) {
    if (error instanceof ControlPlaneError)
      return json({ error: error.message, code: error.code }, error.status);
    return json({ error: "Provider result unverified. Inspect backup inventory before retrying" }, 503);
  }
}
