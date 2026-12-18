import { db, loadMember, logActivity, requireActive, str, type Row } from "./kit.server";
import { openSecret, sealSecret } from "./secret-box.server";
import { CUSTOM_KEY_RE, INTEGRATIONS } from "@/lib/workspace/integrations";
import { can } from "@/lib/workspace/permissions";
import { checkCloudflare, checkCloudinary, checkGithub, checkVercel, type KeyRead } from "@/lib/infra/connection-checks";

export type KeyStatus = { provider: string; key: string; label: string; source: "env" | "saved" | "missing"; updatedAt: string | null; custom?: boolean };

async function adminSql(userId: string, action: "read" | "update") {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (!can(me.role, action, "integration")) {
    // Infrastructure owners (GitHub allow-list) manage the provider keys their pages use,
    // whatever their workspace role. Imported lazily: api.server imports this module.
    const { hasInfraAccess } = await import("./infra/api.server");
    if (!(await hasInfraAccess(userId))) throw new Error("Only administrators can manage integrations.");
  }
  return { sql, me };
}

/**
 * A provider key for connection checks: the deployment variable, else the saved value.
 * Unlike getSecret, a saved value that cannot be decrypted is reported, not returned as "".
 */
export async function readSecret(key: string): Promise<KeyRead> {
  const fromEnv = process.env[key]?.trim();
  if (fromEnv) return { value: fromEnv };
  let stored = "";
  try {
    const sql = await db();
    const rows = await sql<Row>`select value_enc from integrations where key_name = ${key} limit 1`;
    stored = rows[0] ? str(rows[0], "value_enc") : "";
  } catch {
    return { value: "" };
  }
  if (!stored) return { value: "" };
  try {
    return { value: openSecret(stored) };
  } catch {
    return { value: "", unreadable: true };
  }
}

/**
 * For other server code: the value of a provider key. Deployment environment variables win;
 * a key saved on the Integrations page is the fallback. Never send the result to a browser.
 */
export async function getSecret(key: string): Promise<string> {
  const fromEnv = process.env[key]?.trim();
  if (fromEnv) return fromEnv;
  try {
    const sql = await db();
    const rows = await sql<Row>`select value_enc from integrations where key_name = ${key} limit 1`;
    return rows[0] ? openSecret(str(rows[0], "value_enc")) : "";
  } catch {
    return "";
  }
}

let hydratedAt = 0;
const hydrated = new Set<string>();

/**
 * Copies keys saved on the Integrations page into process.env so existing code that reads
 * the environment keeps working. Real deployment variables are never overwritten.
 * Cached for 30 seconds; never throws.
 */
export async function hydrateSavedKeys(force = false): Promise<void> {
  if (!force && Date.now() - hydratedAt < 30_000) return;
  hydratedAt = Date.now();
  try {
    const sql = await db();
    const rows = await sql<Row>`select key_name, value_enc from integrations`;
    const seen = new Set<string>();
    for (const r of rows) {
      const key = str(r, "key_name");
      seen.add(key);
      if (process.env[key] && !hydrated.has(key)) continue;
      // One unreadable key (saved under an older BETTER_AUTH_SECRET) must not stop the rest
      // from loading; the connection test reports it by name.
      try {
        process.env[key] = openSecret(str(r, "value_enc"));
        hydrated.add(key);
      } catch {
        if (hydrated.has(key)) { delete process.env[key]; hydrated.delete(key); }
      }
    }
    for (const key of [...hydrated]) {
      if (!seen.has(key)) {
        delete process.env[key];
        hydrated.delete(key);
      }
    }
  } catch {
    /* table not created yet, or secret missing: fall back to plain environment variables */
  }
}

export async function integrationStatus(userId: string): Promise<KeyStatus[]> {
  const { sql } = await adminSql(userId, "read");
  const saved = await sql<Row>`select provider, key_name, updated_at from integrations`;
  const byKey = new Map(saved.map((r) => [str(r, "key_name"), r]));
  const out: KeyStatus[] = [];
  const known = new Set<string>();
  for (const p of INTEGRATIONS) {
    for (const k of p.keys) {
      known.add(k.key);
      const row = byKey.get(k.key);
      const source = process.env[k.key]?.trim() ? "env" : row ? "saved" : "missing";
      out.push({ provider: p.id, key: k.key, label: k.label, source, updatedAt: row ? str(row, "updated_at") : null });
    }
  }
  for (const r of saved) {
    const key = str(r, "key_name");
    if (!known.has(key)) out.push({ provider: str(r, "provider") || "custom", key, label: key, source: "saved", updatedAt: str(r, "updated_at"), custom: true });
  }
  return out;
}

function validKey(provider: string, key: string): boolean {
  const p = INTEGRATIONS.find((x) => x.id === provider);
  if (!p) return false;
  return p.id === "custom" ? CUSTOM_KEY_RE.test(key) : p.keys.some((k) => k.key === key);
}

export async function saveIntegrationKey(userId: string, input: { provider: string; key: string; value: string }) {
  const { sql, me } = await adminSql(userId, "update");
  const key = input.key.trim();
  const value = input.value.trim();
  if (!validKey(input.provider, key)) throw new Error("Unknown key name.");
  if (value.length < 4 || value.length > 4000) throw new Error("Paste the full key value.");
  await sql`
    insert into integrations (provider, key_name, value_enc, updated_by, updated_at)
    values (${input.provider}, ${key}, ${sealSecret(value)}, ${me.userId}, now())
    on conflict (provider, key_name) do update set value_enc = excluded.value_enc, updated_by = excluded.updated_by, updated_at = now()`;
  await hydrateSavedKeys(true);
  await logActivity(sql, me.userId, "integration.save", "integration", key, `Saved key ${key}`);
  return { ok: true };
}

export async function clearIntegrationKey(userId: string, input: { key: string }) {
  const { sql, me } = await adminSql(userId, "update");
  await sql`delete from integrations where key_name = ${input.key}`;
  await hydrateSavedKeys(true);
  await logActivity(sql, me.userId, "integration.clear", "integration", input.key, `Removed saved key ${input.key}`);
  return { ok: true };
}

async function probe(url: string, headers: Record<string, string>): Promise<{ ok: boolean; message: string }> {
  try {
    const res = await fetch(url, { headers, signal: AbortSignal.timeout(8000) });
    if (res.ok) return { ok: true, message: "Connected." };
    return { ok: false, message: res.status === 401 || res.status === 403 ? "The provider rejected this key." : `The provider answered ${res.status}.` };
  } catch {
    return { ok: false, message: "Could not reach the provider." };
  }
}

export async function testIntegration(userId: string, input: { provider: string }): Promise<{ ok: boolean; message: string }> {
  const { sql, me } = await adminSql(userId, "read");
  let result: { ok: boolean; message: string };
  switch (input.provider) {
    case "github":
      result = await checkGithub(readSecret, fetch);
      break;
    case "cloudflare":
      result = await checkCloudflare(readSecret, fetch);
      break;
    case "vercel":
      result = await checkVercel(readSecret, fetch);
      break;
    case "cloudinary":
      result = await checkCloudinary(readSecret, fetch);
      break;
    case "resend": {
      const token = await getSecret("RESEND_API_KEY");
      result = token ? await probe("https://api.resend.com/domains", { authorization: `Bearer ${token}` }) : { ok: false, message: "No API key saved." };
      break;
    }
    case "cpanel":
      result = await (await import("./cpanel.server")).testCpanel(me.userId);
      break;
    default:
      result = { ok: false, message: "This provider cannot be tested here." };
  }
  // Shared activity log; the outcome only, never the key or the provider's reply.
  await logActivity(sql, me.userId, "integration.test", "integration", input.provider, `Tested ${input.provider}: ${result.ok ? "ok" : "failed"}`);
  return result;
}
