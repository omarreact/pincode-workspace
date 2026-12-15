import { getSql } from "@/lib/db";
import { requireUserId } from "@/lib/auth/verify.server";

const PLATFORMS = new Set(["android"]);
const clip = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

async function readBody(request: Request): Promise<Record<string, unknown>> {
  try {
    const body = (await request.json()) as unknown;
    return body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function parse(body: Record<string, unknown>) {
  const token = clip(body.token, 4096);
  const platform = clip(body.platform, 20) || "android";
  if (token.length < 20 || /\s/.test(token)) throw new Error("A valid device token is required.");
  if (!PLATFORMS.has(platform)) throw new Error("Unsupported platform.");
  return { token, platform };
}

/** The native app registers (or refreshes) its push token while signed in with the website's session cookie. */
export async function registerDeviceToken(request: Request): Promise<Response> {
  const userId = await requireUserId();
  const body = await readBody(request);
  const { token, platform } = parse(body);
  const sql = await getSql();
  // A token belongs to whoever signed in on that device last, so a shared phone never pushes to the old user.
  await sql`
    insert into device_tokens (token, user_id, platform, device_name, app_version)
    values (${token}, ${userId}, ${platform}, ${clip(body.deviceName, 80)}, ${clip(body.appVersion, 20)})
    on conflict (token) do update set
      user_id = excluded.user_id, platform = excluded.platform, device_name = excluded.device_name,
      app_version = excluded.app_version, last_seen_at = now()`;
  return Response.json({ ok: true });
}

/** Called on sign-out: only removes the token if it belongs to the signed-in user. */
export async function unregisterDeviceToken(request: Request): Promise<Response> {
  const userId = await requireUserId();
  const { token } = parse(await readBody(request));
  const sql = await getSql();
  await sql`delete from device_tokens where token = ${token} and user_id = ${userId}`;
  return Response.json({ ok: true });
}

/** Digital Asset Links so https://team.pincodeit.com links open inside the Android app. */
export function assetLinks(): Response {
  const prints = (process.env.ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/.test(s));
  const body = prints.length
    ? [{ relation: ["delegate_permission/common.handle_all_urls"], target: { namespace: "android_app", package_name: "com.pincodeit.workspace", sha256_cert_fingerprints: prints } }]
    : [];
  return new Response(JSON.stringify(body), { headers: { "content-type": "application/json", "cache-control": "public, max-age=300" } });
}

/** What the native shell compares itself against. Bump these when a new shell release is published. */
export function shellVersion(url: URL): Response {
  const platform = url.searchParams.get("platform") === "windows" ? "windows" : "android";
  const current = Number(url.searchParams.get("current") ?? 0) || 0;
  const latest = Number(process.env[`NATIVE_${platform.toUpperCase()}_VERSION_CODE`] ?? 1) || 1;
  return Response.json({
    versionCode: latest,
    versionName: process.env[`NATIVE_${platform.toUpperCase()}_VERSION_NAME`] ?? "1.0.0",
    updateAvailable: latest > current,
    notes: process.env[`NATIVE_${platform.toUpperCase()}_NOTES`] ?? "",
    downloadUrl: process.env.NATIVE_RELEASES_URL ?? "",
  });
}
