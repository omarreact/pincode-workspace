import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { protectGoogleBusiness, errorJson } from "@/server/infra/google-business/route-guard";
import { updateLocation, locationPatchPreview, auditGBP } from "@/server/infra/google-business/server";
import { protectGBPMutation } from "@/server/infra/google-business/rate-limit";
const field = z.enum(["websiteUri","phoneNumbers","regularHours","storefrontAddress"]);
const schema = z.object({
  fields: z.array(field).min(1).max(4),
  mode: z.enum(["preview","validate","apply"]),
  confirm: z.literal("UPDATE_LOCATION").optional(),
}).strict();
export async function POST(req: Request) {
  const gate = await protectGoogleBusiness(req, true);
  if (!gate.ok) return gate.response;
  let input: unknown;
  try {
    const raw = await req.text();
    if (raw.length > 2000) return errorJson("Request too large", 413);
    input = JSON.parse(raw);
  } catch { return errorJson("Invalid JSON", 400); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return errorJson("Invalid location update selection", 400);
  const { mode, fields, confirm } = parsed.data;
  if (mode === "preview") {
    return NextResponse.json({ mode, ...locationPatchPreview(fields), changesApplied: false },
      { headers: { "Cache-Control": "no-store" } });
  }
  if (mode === "apply" && (process.env.GBP_WRITES_ENABLED !== "true" || confirm !== "UPDATE_LOCATION"))
    return errorJson("Changes require GBP_WRITES_ENABLED and explicit UPDATE_LOCATION confirmation.", 403);
  try {
    if (mode === "apply") await protectGBPMutation(gate.user.id, "location");
    const result = await updateLocation(fields, mode === "validate");
    if (mode === "apply") await auditGBP("updated_location", gate.user.id, { fields });
    return NextResponse.json({ mode, validated: mode === "validate", updated: mode === "apply", result },
      { headers: { "Cache-Control": "no-store" } });
  } catch {
    return errorJson("Google did not confirm the requested location operation. Verify OAuth, edit permissions and profile status.", 502);
  }
}
