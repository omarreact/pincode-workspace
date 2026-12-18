import { NextResponse } from "@/server/infra/next-compat.server";
import { getOrigin, getUser } from "@/server/infra/auth.server";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import { uploadCpanelFile } from "@/server/infra/cpanel/advanced";

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const actor = await getUser();
  if (!actor) return json({ error: "Administrator login required" }, 401);
  try {
    if (request.headers.get("origin") !== getOrigin() || request.headers.get("sec-fetch-site") === "cross-site")
      return json({ error: "Cross-origin upload refused" }, 403);
  } catch { return json({ error: "Application origin unavailable" }, 503); }
  if (!request.headers.get("content-type")?.startsWith("multipart/form-data;"))
    return json({ error: "Multipart upload required" }, 415);
  const declaredSize = Number(request.headers.get("content-length") || "0");
  if (declaredSize > 5_300_000) return json({ error: "Upload too large" }, 413);
  let form: FormData;
  try { form = await request.formData(); }
  catch { return json({ error: "Malformed upload" }, 400); }
  const file = form.get("file");
  const dir = form.get("dir");
  const confirmation = form.get("confirmation");
  if (!(file instanceof File) || typeof dir !== "string" || typeof confirmation !== "string")
    return json({ error: "Invalid upload parameters" }, 400);
  try {
    return json(await uploadCpanelFile(dir, file, actor.id, confirmation), 200);
  } catch (error) {
    if (error instanceof ControlPlaneError) return json({ error: error.message, code: error.code }, error.status);
    console.error("[cpanel] Upload unavailable", { actor: actor.id });
    return json({ error: "Provider result unverified; check audit history before retrying" }, 503);
  }
}
