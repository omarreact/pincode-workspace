import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { db, str, type Row } from "./kit.server";

/**
 * Per-member Google Drive link. Scope is `drive.file`: the app can only see files and folders it
 * created itself, never the rest of the person's Drive. The refresh token is stored AES-256-GCM
 * encrypted with a key derived from BETTER_AUTH_SECRET; it never reaches the browser.
 */
const SCOPE = "openid email https://www.googleapis.com/auth/drive.file";
const ROOT = "PINCODE Workspace";

const env = (k: string) => process.env[k]?.trim() || "";
export const loadDriveKeys = async () => (await import("./integrations.server")).hydrateSavedKeys();
export const driveConfigured = () => Boolean(env("GOOGLE_CLIENT_ID") && env("GOOGLE_CLIENT_SECRET") && env("BETTER_AUTH_SECRET"));

function key() {
  return createHash("sha256").update(`drive-token-key:${env("BETTER_AUTH_SECRET")}`).digest();
}
function seal(text: string) {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  const enc = Buffer.concat([c.update(text, "utf8"), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString("base64")).join(".");
}
function open(blob: string) {
  const [iv, tag, enc] = blob.split(".").map((p) => Buffer.from(p, "base64"));
  const d = createDecipheriv("aes-256-gcm", key(), iv);
  d.setAuthTag(tag);
  return Buffer.concat([d.update(enc), d.final()]).toString("utf8");
}
function sign(payload: string) {
  return createHmac("sha256", key()).update(payload).digest("base64url");
}
export function makeState(userId: string) {
  const body = Buffer.from(JSON.stringify({ u: userId, t: Date.now() })).toString("base64url");
  return `${body}.${sign(body)}`;
}
export function readState(state: string): string | null {
  const [body, mac] = state.split(".");
  if (!body || !mac) return null;
  const good = sign(body);
  if (mac.length !== good.length || !timingSafeEqual(Buffer.from(mac), Buffer.from(good))) return null;
  const { u, t } = JSON.parse(Buffer.from(body, "base64url").toString()) as { u: string; t: number };
  return Date.now() - t < 10 * 60_000 ? u : null;
}

export function redirectUri(origin: string) {
  const base = env("BETTER_AUTH_URL") || origin;
  return `${base.replace(/\/+$/, "")}/api/drive/callback`;
}
export function authUrl(userId: string, origin: string) {
  const p = new URLSearchParams({
    client_id: env("GOOGLE_CLIENT_ID"),
    redirect_uri: redirectUri(origin),
    response_type: "code",
    scope: SCOPE,
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "false",
    state: makeState(userId),
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

export async function finishConnect(code: string, state: string, origin: string) {
  const userId = readState(state);
  if (!userId) throw new Error("This connection request expired. Please try again.");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ code, client_id: env("GOOGLE_CLIENT_ID"), client_secret: env("GOOGLE_CLIENT_SECRET"), redirect_uri: redirectUri(origin), grant_type: "authorization_code" }),
  });
  const tok = (await res.json()) as { refresh_token?: string; id_token?: string; scope?: string; error_description?: string };
  if (!res.ok) throw new Error(tok.error_description || "Google refused the connection.");
  if (!tok.refresh_token) throw new Error("Google did not return offline access. Remove the app in your Google account permissions and try again.");
  if (!tok.scope?.includes("drive.file")) throw new Error("Drive permission was not granted.");
  let email = "";
  try {
    email = (JSON.parse(Buffer.from((tok.id_token ?? "").split(".")[1], "base64url").toString()) as { email?: string }).email ?? "";
  } catch {
    /* email is only a label */
  }
  const sql = await db();
  await sql`
    insert into drive_accounts (user_id, google_email, refresh_token_enc) values (${userId}, ${email}, ${seal(tok.refresh_token)})
    on conflict (user_id) do update set google_email = excluded.google_email, refresh_token_enc = excluded.refresh_token_enc, connected_at = now()`;
}

export async function driveStatus(userId: string) {
  const sql = await db();
  const rows = await sql<Row>`select google_email from drive_accounts where user_id = ${userId}`;
  return { configured: driveConfigured(), connected: Boolean(rows[0]), email: rows[0] ? str(rows[0], "google_email") : "" };
}

async function accessFor(userId: string) {
  const sql = await db();
  const rows = await sql<Row>`select refresh_token_enc from drive_accounts where user_id = ${userId}`;
  if (!rows[0]) throw new Error("Connect your Google Drive first (Profile, Google Drive).");
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: env("GOOGLE_CLIENT_ID"), client_secret: env("GOOGLE_CLIENT_SECRET"), refresh_token: open(str(rows[0], "refresh_token_enc")), grant_type: "refresh_token" }),
  });
  const tok = (await res.json()) as { access_token?: string; expires_in?: number; error?: string };
  if (!res.ok || !tok.access_token) {
    if (tok.error === "invalid_grant") await sql`delete from drive_accounts where user_id = ${userId}`;
    throw new Error("Google Drive access was revoked. Please connect it again.");
  }
  return tok.access_token;
}

async function g(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`https://www.googleapis.com/drive/v3/${path}`, { ...init, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...(init?.headers ?? {}) } });
  const json = (await res.json().catch(() => ({}))) as Record<string, any>;
  if (!res.ok) throw new Error(json.error?.message || `Google Drive error ${res.status}`);
  return json;
}

async function folder(token: string, name: string, parent?: string): Promise<string> {
  const esc = name.replace(/'/g, "\\'");
  const q = `mimeType='application/vnd.google-apps.folder' and name='${esc}' and trashed=false${parent ? ` and '${parent}' in parents` : ""}`;
  const found = await g(token, `files?q=${encodeURIComponent(q)}&fields=files(id)&pageSize=1`);
  if (found.files?.[0]?.id) return found.files[0].id as string;
  const made = await g(token, "files?fields=id", { method: "POST", body: JSON.stringify({ name, mimeType: "application/vnd.google-apps.folder", parents: parent ? [parent] : undefined }) });
  return made.id as string;
}

/** Short-lived token + target folder, so the browser can upload straight to Drive (no size limit on our server). */
export async function driveUploadTarget(userId: string, sub: "Received files" | "Files") {
  const token = await accessFor(userId);
  const root = await folder(token, ROOT);
  const target = await folder(token, sub, root);
  return { accessToken: token, folderId: target };
}

export async function driveShare(userId: string, fileId: string) {
  const token = await accessFor(userId);
  await g(token, `files/${encodeURIComponent(fileId)}/permissions`, { method: "POST", body: JSON.stringify({ role: "reader", type: "anyone" }) });
  const f = await g(token, `files/${encodeURIComponent(fileId)}?fields=webViewLink`);
  return { link: f.webViewLink as string };
}

export async function driveDisconnect(userId: string) {
  const sql = await db();
  const rows = await sql<Row>`select refresh_token_enc from drive_accounts where user_id = ${userId}`;
  if (rows[0]) {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(open(str(rows[0], "refresh_token_enc")))}`, { method: "POST" });
    } catch {
      /* best effort */
    }
  }
  await sql`delete from drive_accounts where user_id = ${userId}`;
  return { ok: true };
}
