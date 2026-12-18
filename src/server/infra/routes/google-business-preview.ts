import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { postPreview } from "@/server/infra/google-business/content";
import { protectGoogleBusiness, errorJson } from "@/server/infra/google-business/route-guard";
const schema = z.object({
  caption: z.string().min(1).max(3500),
  action: z.enum(["LEARN_MORE","BOOK","ORDER","SHOP","SIGN_UP","CALL"]),
  url: z.string().max(2048).optional(), imageUrl: z.string().max(2048).optional(),
}).strict();
export async function POST(req: Request) {
  const gate = await protectGoogleBusiness(req, true);
  if (!gate.ok) return gate.response;
  let raw: string;
  try { raw = await req.text(); } catch { return errorJson("Invalid body", 400); }
  if (raw.length > 8000) return errorJson("Request too large", 413);
  let input: unknown;
  try { input = JSON.parse(raw); } catch { return errorJson("Invalid JSON", 400); }
  const data = schema.safeParse(input);
  if (!data.success) return errorJson("Invalid post fields.", 400);
  try {
    const result = postPreview(data.data);
    return NextResponse.json({ mode: "preview", payload: result, published: false }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) { return errorJson(e instanceof Error ? e.message : "Invalid draft", 400); }
}
