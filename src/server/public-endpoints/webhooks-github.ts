// Ported unchanged from the admin app (app/api/webhooks/github), Agency OS deployment tracking in Firestore.
// Separate from the team app's /api/github/webhook. Guard: HMAC-SHA256 signature with GITHUB_WEBHOOK_SECRET.
import { createHmac, timingSafeEqual } from "node:crypto";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
export async function POST(request: Request) {
  const secret = process.env.GITHUB_WEBHOOK_SECRET;
  if (!secret) return Response.json({ error: "Webhook disabled" }, { status: 503 });
  const text = await request.text();
  if (text.length > 1000000) return Response.json({ error: "Payload too large" }, { status: 413 });
  const signed = request.headers.get("x-hub-signature-256");
  if (!signed || !/^sha256=[a-f0-9]{64}$/i.test(signed))
    return Response.json({ error: "Bad signature" }, { status: 401 });
  const expected = createHmac("sha256", secret).update(text).digest();
  const actual = Buffer.from(signed.slice(7), "hex");
  if (expected.length !== actual.length || !timingSafeEqual(expected, actual))
    return Response.json({ error: "Bad signature" }, { status: 401 });
  const delivery = request.headers.get("x-github-delivery");
  if (!delivery || !/^[\w-]{1,150}$/.test(delivery))
    return Response.json({ error: "Missing delivery id" }, { status: 400 });
  let data: { repository?: { full_name?: string }; after?: string; ref?: string };
  try { data = JSON.parse(text); }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }
  const db = agencyDb();
  const repo = data.repository?.full_name;
  if (typeof repo !== "string" || !repo.startsWith((process.env.GITHUB_OWNER || "omarreact") + "/"))
    return Response.json({ accepted: true, unmanaged: true });
  const event = request.headers.get("x-github-event") || "unknown";
  if (event !== "push") return Response.json({ accepted: true, ignored: true });
  const ref = db.collection("webhookEvents").doc("github_" + delivery);
  try {
    await ref.create({ provider: "github", event, repository: repo, ref: data.ref || null,
      commitSha: data.after || null, receivedAt: Date.now() });
    return Response.json({ accepted: true });
  } catch (error: unknown) {
    if (typeof error === "object" && error !== null &&
      "code" in error && Number((error as { code: unknown }).code) === 6)
      return Response.json({ accepted: true, duplicate: true });
    return Response.json({ error: "Unable to persist event" }, { status: 503 });
  }
}
