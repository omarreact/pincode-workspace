import { z } from "zod";
import { NextResponse } from "@/server/infra/next-compat.server";
import { getOrigin, getUser } from "@/server/infra/auth.server";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import { changeDatabase } from "@/server/infra/cpanel/service";
import { deletionConfirmation } from "@/server/infra/cpanel/policy";

const schema = z.object({
  action: z.enum(["create_database", "delete_database"]),
  database: z.string().min(3).max(64),
  confirmation: z.string().max(100),
  backupVerified: z.boolean().optional(),
}).strict();

function json(body: unknown, status: number) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  const user = await getUser();
  if (!user) return json({ error: "Administrator login required" }, 401);
  try {
    if (request.headers.get("origin") !== getOrigin() ||
        request.headers.get("sec-fetch-site") === "cross-site")
      return json({ error: "Cross-origin request denied" }, 403);
  } catch {
    return json({ error: "Application origin unavailable" }, 503);
  }
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json")
    return json({ error: "JSON required" }, 415);
  let input: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 4096) return json({ error: "Request too large" }, 413);
    input = JSON.parse(raw);
  } catch { return json({ error: "Malformed JSON" }, 400); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return json({ error: "Invalid operation" }, 400);
  const { action, database, confirmation, backupVerified } = parsed.data;
  const expected = action === "delete_database" ? deletionConfirmation(database) : "CREATE " + database;
  if (confirmation !== expected)
    return json({ error: "Type the exact confirmation phrase" }, 409);
  if (action === "delete_database" && backupVerified !== true)
    return json({ error: "Verified external backup confirmation is required" }, 409);
  try {
    const result = await changeDatabase({ action, database }, user.id);
    return json(result, 200);
  } catch (error) {
    if (error instanceof ControlPlaneError) return json({ error: error.message, code: error.code }, error.status);
    console.error("[cpanel] Database operation unavailable", { action, actor: user.id });
    return json({ error: "Hosting operation unavailable; check provider state before retrying" }, 503);
  }
}
