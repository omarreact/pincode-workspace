import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { protectGoogleBusiness, errorJson } from "@/server/infra/google-business/route-guard";
import { publishPost, auditGBP } from "@/server/infra/google-business/server";
import { protectGBPMutation } from "@/server/infra/google-business/rate-limit";
import { postPreview } from "@/server/infra/google-business/content";
const schema = z.object({
  caption: z.string().min(1).max(3500),
  action: z.enum(["LEARN_MORE","BOOK","ORDER","SHOP","SIGN_UP","CALL"]),
  url: z.string().max(2048).optional(), imageUrl: z.string().max(2048).optional(),
  confirm: z.literal("PUBLISH"),
}).strict();
export async function POST(req: Request) {
  const gate = await protectGoogleBusiness(req, true);
  if (!gate.ok) return gate.response;
  if (process.env.GBP_WRITES_ENABLED !== "true") return errorJson("Publishing is disabled. Set GBP_WRITES_ENABLED only after authorization and tests.", 503);
  let input: unknown;
  try {
    const body = await req.text();
    if (body.length > 8000) return errorJson("Request too large", 413);
    input = JSON.parse(body);
  } catch { return errorJson("Invalid JSON", 400); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return errorJson("Valid draft and explicit PUBLISH confirmation required.", 400);
  try {
    postPreview(parsed.data);
    await protectGBPMutation(gate.user.id, "post");
    const result = await publishPost(parsed.data);
    await auditGBP("published_post", gate.user.id, { remoteName: result.name || null });
    return NextResponse.json({ published: true, name: result.name || null },
      { headers: { "Cache-Control": "no-store" } });
  } catch {
    return errorJson("Publish not confirmed. Check Google API permissions and the administrator audit log before retrying.", 502);
  }
}
