import { createHmac, randomBytes } from "node:crypto";

/**
 * Object storage on the PINCODE cPanel server (deploy/cpanel-storage/index.php).
 * The workspace signs a short-lived token for every call; the cPanel API only accepts valid tokens.
 * Needs CPANEL_STORAGE_URL and CPANEL_STORAGE_SECRET. Without them the workspace keeps its own storage.
 */

const ID_RE = /^[A-Za-z0-9_-]{8,64}$/;
const TIMEOUT_MS = 60_000;

function config(): { base: string; secret: string } | null {
  const base = process.env.CPANEL_STORAGE_URL?.trim().replace(/\/+$/, "");
  const secret = process.env.CPANEL_STORAGE_SECRET?.trim();
  if (!base || !secret || !/^https:\/\//.test(base)) return null;
  return { base, secret };
}

export function cpanelStorageConfigured(): boolean {
  return config() !== null;
}

export function cpanelObjectId(seed: string): string {
  const clean = seed.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 40);
  return `${clean || "obj"}-${randomBytes(6).toString("hex")}`;
}

export function signToken(secret: string, claims: Record<string, unknown>, ttlSeconds = 120, now = Date.now()): string {
  const payload = Buffer.from(JSON.stringify({ ...claims, exp: Math.floor(now / 1000) + ttlSeconds })).toString("base64url");
  const sig = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${sig}`;
}

function endpoint(id: string, claims: Record<string, unknown>): string {
  const cfg = config();
  if (!cfg) throw new Error("cPanel storage is not configured.");
  if (!ID_RE.test(id)) throw new Error("Invalid cPanel storage id.");
  return `${cfg.base}/v1/files/${id}?t=${signToken(cfg.secret, { id, ...claims })}`;
}

export async function cpanelPut(id: string, bytes: Buffer, meta: { name?: string; mime?: string } = {}): Promise<void> {
  const url = endpoint(id, { op: "put", name: meta.name ?? id, type: meta.mime ?? "application/octet-stream", max: bytes.length });
  const response = await fetch(url, {
    method: "PUT",
    body: new Uint8Array(bytes),
    headers: { "content-type": "application/octet-stream" },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (response.status !== 201) throw new Error(`cPanel storage refused the upload (${response.status}).`);
}

export async function cpanelGet(id: string): Promise<Buffer<ArrayBuffer>> {
  const response = await fetch(endpoint(id, { op: "get" }), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!response.ok) throw new Error(`cPanel storage could not read the file (${response.status}).`);
  return Buffer.from(await response.arrayBuffer());
}

export async function cpanelDelete(id: string): Promise<void> {
  const response = await fetch(endpoint(id, { op: "del" }), { method: "DELETE", signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (response.status !== 204 && response.status !== 404) throw new Error(`cPanel storage could not delete the file (${response.status}).`);
}

export async function cpanelHealth(): Promise<{ configured: boolean; ok: boolean; error?: string }> {
  const cfg = config();
  if (!cfg) return { configured: false, ok: false };
  try {
    const response = await fetch(`${cfg.base}/health`, { signal: AbortSignal.timeout(8_000) });
    return response.ok ? { configured: true, ok: true } : { configured: true, ok: false, error: `HTTP ${response.status}` };
  } catch (error) {
    return { configured: true, ok: false, error: error instanceof Error ? error.message : "unreachable" };
  }
}
