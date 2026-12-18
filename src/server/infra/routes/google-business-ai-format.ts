import { NextResponse } from "@/server/infra/next-compat.server";
import { z } from "zod";
import { Redis } from "@upstash/redis";
import { protectGoogleBusiness, errorJson } from "@/server/infra/google-business/route-guard";
import { plainTextCaption } from "@/server/infra/google-business/content";

const schema = z.object({
  caption: z.string().min(1).max(3000),
  visualDescription: z.string().max(500).optional(),
}).strict();

export async function POST(request: Request) {
  const gate = await protectGoogleBusiness(request, true);
  if (!gate.ok) return gate.response;
  let input: unknown;
  try {
    const raw = await request.text();
    if (raw.length > 6000) return errorJson("Input is too large", 413);
    input = JSON.parse(raw);
  } catch { return errorJson("Invalid request body", 400); }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return errorJson("Caption is required; optional visual description must be 500 characters or less", 400);

  const deterministic = plainTextCaption(parsed.data.caption);
  if (!deterministic || deterministic.length > 1500) {
    return errorJson("Caption must contain between 1 and 1500 characters after formatting", 400);
  }

  const key = process.env.GEMINI_API_KEY;
  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
  // Honest fallback: deterministic formatter is not represented as AI-generated.
  if (!key || process.env.PINCODE_AI_ENABLED !== "true" || !redisUrl || !redisToken) {
    return NextResponse.json({ caption: deterministic, mode: "deterministic", aiUsed: false },
      { headers: { "Cache-Control": "no-store" } });
  }
  try {
    const redis = new Redis({ url: redisUrl, token: redisToken });
    const hour = Math.floor(Date.now() / 3600000);
    const quotaKey = "pincode:gbp:ai:" + gate.user.id + ":" + hour;
    const count = await redis.incr(quotaKey);
    if (count === 1) await redis.expire(quotaKey, 3700);
    if (count > 12) return errorJson("AI caption quota exceeded for this hour", 429);
  } catch { return errorJson("AI rate limiting is currently unavailable", 503); }

  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";
  if (!/^[a-zA-Z0-9._-]{3,100}$/.test(model)) return errorJson("AI model is misconfigured", 503);
  try {
    const result = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/" + encodeURIComponent(model) + ":generateContent", {
      method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": key },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text:
          "You are an editor for PINCODE IT's Google Business Profile. Rewrite the user-provided caption into concise, accurate plain text, suitable for a public business update (max 1100 characters). " +
          "Preserve the original language, including Bangla. Do not fabricate discounts, credentials, prices, URLs, hours, capabilities, business outcomes, awards, or factual claims. " +
          "Do not output Markdown, hashtags, HTML, a title, explanations, or a call-to-action button. Only output the revised caption. " +
          "The brand name is PINCODE IT and the tagline is Coding Made Simple. Images are not analyzed unless their contents are explicitly described by the user."
        }] },
        contents: [{ role: "user", parts: [{ text:
          "Caption: " + parsed.data.caption + "\nVisual description supplied by editor: " + (parsed.data.visualDescription || "None")
        }] }],
        generationConfig: { temperature: 0.35, maxOutputTokens: 700 },
      }),
      cache: "no-store", signal: AbortSignal.timeout(20000),
    });
    if (!result.ok) return errorJson("The AI provider did not complete the request", 502);
    const data = await result.json() as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const generated = plainTextCaption(data.candidates?.[0]?.content?.parts?.map(x => x.text || "").join("") || "");
    if (!generated || generated.length > 1500) return errorJson("The AI returned content that requires manual editing", 422);
    return NextResponse.json({ caption: generated, mode: "gemini", aiUsed: true },
      { headers: { "Cache-Control": "no-store" } });
  } catch { return errorJson("The AI formatter could not complete this request", 502); }
}
