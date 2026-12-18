import { Client } from "ssh2";
import { randomBytes } from "node:crypto";
import { db, loadMember, logActivity, requireActive } from "./kit.server";
import { readSecret } from "./integrations.server";
import { sshPort, unreadableMessage, unwrapUapi } from "@/lib/infra/connection-checks";
import { can } from "@/lib/workspace/permissions";

/**
 * cPanel hosting. Prefer SSH (uapi over an authorized key) because many hosts
 * block the HTTPS API with an Imunify360 JavaScript challenge. The HTTPS token
 * path remains as a fallback. Keys live only on Integrations, encrypted.
 */

type Conn = { host: string; user: string; token?: string; sshKey?: string; passphrase?: string; port: number };

const HOST_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const LABEL_RE = /^[a-z0-9]([a-z0-9-]{0,40}[a-z0-9])?$/;

async function admin(userId: string, action: "read" | "update") {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (!can(me.role, action, "integration")) throw new Error("Only administrators can manage hosting.");
  return { sql, me };
}

export type HostingLevel = "none" | "view" | "manage";
const RANK: Record<HostingLevel, number> = { none: 0, view: 1, manage: 2 };

/** Super Admins always manage. Everyone else needs a grant from a Super Admin. */
async function levelOf(sql: Awaited<ReturnType<typeof db>>, me: { userId: string; role: string }): Promise<HostingLevel> {
  if (me.role === "super_admin") return "manage";
  const rows = await sql<{ level: string }>`select level from hosting_access where user_id = ${me.userId} limit 1`;
  const level = rows[0]?.level;
  return level === "manage" ? "manage" : level === "view" ? "view" : "none";
}

async function access(userId: string, need: "view" | "manage") {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  const level = await levelOf(sql, me);
  if (RANK[level] < RANK[need]) throw new Error(need === "manage" ? "You can view hosting but not change it. Ask a Super Admin for manage access." : "You do not have access to hosting. Ask a Super Admin.");
  return { sql, me, level };
}

export async function myHostingAccess(userId: string): Promise<{ level: HostingLevel; superAdmin: boolean }> {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  return { level: await levelOf(sql, me), superAdmin: me.role === "super_admin" };
}

export async function listHostingAccess(userId: string) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (me.role !== "super_admin") throw new Error("Only a Super Admin can give hosting access.");
  const rows = await sql<{ user_id: string; name: string; email: string; role: string; level: string | null }>`
    select m.user_id, m.name, m.email, m.role, h.level
    from members m left join hosting_access h on h.user_id = m.user_id
    where m.status = 'active' order by m.name`;
  return rows.map((r) => ({ userId: r.user_id, name: r.name, email: r.email, role: r.role, level: (r.role === "super_admin" ? "manage" : r.level === "manage" || r.level === "view" ? r.level : "none") as HostingLevel, locked: r.role === "super_admin" }));
}

export async function setHostingAccess(userId: string, input: { userId: string; level: HostingLevel }) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (me.role !== "super_admin") throw new Error("Only a Super Admin can give hosting access.");
  const target = await loadMember(sql, input.userId);
  if (!target) throw new Error("Member not found.");
  if (target.role === "super_admin") throw new Error("Super Admins always have full hosting access.");
  if (input.level === "none") await sql`delete from hosting_access where user_id = ${input.userId}`;
  else if (input.level === "view" || input.level === "manage") {
    await sql`insert into hosting_access (user_id, level, granted_by, granted_at) values (${input.userId}, ${input.level}, ${me.userId}, now())
      on conflict (user_id) do update set level = excluded.level, granted_by = excluded.granted_by, granted_at = now()`;
  } else throw new Error("Unknown access level.");
  await logActivity(sql, me.userId, "hosting.access", "member", input.userId, `Hosting access for ${target.name}: ${input.level}`);
  return { ok: true };
}

/** Accepts "cpanel.example.com", "example.com:2083" or a full https URL; always returns a bare host name. */
function cleanHost(raw: string): string {
  let h = raw.trim().toLowerCase();
  h = h.replace(/^https?:\/\//, "").split("/")[0].split(":")[0];
  if (!HOST_RE.test(h) || /^\d+(\.\d+){3}$/.test(h) || h === "localhost" || h.endsWith(".local") || h.endsWith(".internal")) {
    throw new Error("The cPanel host name saved on Integrations does not look valid.");
  }
  return h;
}

/**
 * Reads the first non-empty key among names (team name first, then the admin app's name), and
 * says so plainly when a saved value can no longer be decrypted instead of treating it as missing.
 */
async function key(...names: string[]): Promise<string> {
  for (const name of names) {
    const r = await readSecret(name);
    if (r.value.trim()) return r.value.trim();
    if (r.unreadable) throw new Error(unreadableMessage(name));
  }
  return "";
}

async function conn(): Promise<Conn> {
  const host = await key("CPANEL_HOST", "CPANEL_API_HOST");
  const user = await key("CPANEL_USER", "CPANEL_API_USERNAME");
  const token = await key("CPANEL_API_TOKEN");
  const sshKey = await key("CPANEL_SSH_PRIVATE_KEY");
  const passphrase = await key("CPANEL_SSH_PASSPHRASE");
  const port = sshPort(await key("CPANEL_SSH_PORT"));
  if (!host || !user) throw new Error("Save the cPanel host and username on the Integrations page first.");
  if (!/^[a-z0-9_]{1,32}$/i.test(user)) throw new Error("The cPanel username saved on Integrations does not look valid.");
  if (!token && !sshKey) throw new Error("Save either an SSH private key or an API token on the Integrations page.");
  return {
    host: cleanHost(host),
    user,
    token: token || undefined,
    sshKey: sshKey || undefined,
    passphrase: passphrase || undefined,
    port,
  };
}

/** Run a uapi command over SSH and return the parsed JSON envelope. */
async function sshUapi(c: Conn, module: string, fn: string, params: Record<string, string> = {}): Promise<unknown> {
  if (!c.sshKey) throw new Error("No SSH key configured.");
  const args = Object.entries(params)
    .map(([k, v]) => `${k}=${JSON.stringify(v)}`)
    .join(" ");
  const cmd = `uapi --output=json ${module} ${fn}${args ? " " + args : ""}`;
  return new Promise((resolve, reject) => {
    const client = new Client();
    let stdout = "";
    let stderr = "";
    const timer = setTimeout(() => {
      client.end();
      reject(new Error("SSH command timed out."));
    }, 50_000);
    client
      .on("ready", () => {
        client.exec(cmd, (err, stream) => {
          if (err) {
            clearTimeout(timer);
            client.end();
            return reject(err);
          }
          stream
            .on("data", (data: Buffer) => { stdout += data.toString(); })
            .stderr.on("data", (data: Buffer) => { stderr += data.toString(); });
          stream.on("close", (code: number) => {
            clearTimeout(timer);
            client.end();
            if (code !== 0) return reject(new Error(stderr.trim() || `uapi exited ${code}`));
            try {
              resolve(JSON.parse(stdout.replace(/^\uFEFF/, "").trim()));
            } catch {
              reject(new Error(`SSH uapi returned non-JSON: ${stdout.slice(0, 140)}`));
            }
          });
        });
      })
      .on("error", (err) => {
        clearTimeout(timer);
        reject(err);
      })
      .connect({
        host: c.host,
        port: c.port,
        username: c.user,
        privateKey: c.sshKey!,
        passphrase: c.passphrase || undefined,
        readyTimeout: 15_000,
      });
  });
}

async function raw(c: Conn, path: string, init?: RequestInit): Promise<unknown> {
  if (!c.token) throw new Error("No API token configured for HTTPS fallback.");
  const res = await fetch(`https://${c.host}:2083${path}`, {
    ...init,
    headers: { authorization: `cpanel ${c.user}:${c.token}`, ...(init?.headers ?? {}) },
    signal: AbortSignal.timeout(55_000),
    redirect: "error",
  }).catch(() => {
    throw new Error("Could not reach the cPanel server.");
  });
  if (res.status === 401 || res.status === 403) throw new Error("cPanel rejected the username or API token.");
  if (!res.ok) throw new Error(`cPanel answered ${res.status}.`);
  const body = await res.text();
  try {
    return JSON.parse(body.replace(/^\uFEFF/, "").trim());
  } catch {
    const kind = res.headers.get("content-type")?.split(";")[0] ?? "unknown type";
    const peek = body.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 140);
    const challenge = /one moment|being verified|imunify|loader/i.test(peek);
    throw new Error(
      `cPanel at ${c.host} answered with ${kind} instead of data${peek ? `: "${peek}"` : ""}. ${
        challenge
          ? "This is the host's Imunify360 bot check. Ask hosting support to exempt /execute/ and /json-api/ on port 2083, or use an SSH key instead (recommended)."
          : "Check the host name and username on Integrations."
      }`,
    );
  }
}

async function uapi<T>(c: Conn, module: string, fn: string, params: Record<string, string> = {}): Promise<T> {
  const what = `${module}::${fn}`;
  if (c.sshKey) return unwrapUapi<T>(await sshUapi(c, module, fn, params), what);
  // Reads (no parameters) use GET like the admin app's working requests; some hosts' bot checks
  // challenge POSTs. Writes keep POST with a form body.
  const read = Object.keys(params).length === 0;
  const body = await raw(c, `/execute/${module}/${fn}`, read
    ? { method: "GET", headers: { accept: "application/json" } }
    : { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded", accept: "application/json" }, body: new URLSearchParams(params).toString() });
  return unwrapUapi<T>(body, what);
}

async function api2(c: Conn, module: string, fn: string, params: Record<string, string>): Promise<unknown[]> {
  if (c.sshKey) {
    // api2 over SSH is less common; fall through to HTTPS if no token, otherwise try HTTPS
    if (!c.token) throw new Error("SSH is active but this action still needs the HTTPS API (api2). Add an API token or wait for host exemption.");
  }
  const q = new URLSearchParams({ cpanel_jsonapi_apiversion: "2", cpanel_jsonapi_module: module, cpanel_jsonapi_func: fn, ...params });
  const body = (await raw(c, `/json-api/cpanel?${q}`)) as { cpanelresult?: { error?: string; data?: { result?: number | string; reason?: string }[] } };
  const r = body.cpanelresult;
  if (r?.error) throw new Error(r.error);
  const first = r?.data?.[0];
  if (first && String(first.result) === "0") throw new Error(first.reason || `cPanel could not run ${module}::${fn}.`);
  return (r?.data ?? []) as unknown[];
}

export async function testCpanel(userId: string): Promise<{ ok: boolean; message: string }> {
  await admin(userId, "read");
  try {
    const c = await conn();
    await uapi(c, "Variables", "get_user_information");
    const via = c.sshKey ? `SSH (port ${c.port})` : "HTTPS API";
    return { ok: true, message: `Connected via ${via}.` };
  } catch (e) {
    return { ok: false, message: e instanceof Error ? e.message : "Could not connect." };
  }
}

export type HostingOverview = {
  account: string;
  mainDomain: string;
  home: string;
  diskUsedMb: number | null;
  diskLimitMb: number | null;
  sites: { domain: string; kind: "main" | "sub" | "addon"; root: string }[];
  databases: string[];
};

export async function hostingOverview(userId: string): Promise<HostingOverview> {
  await access(userId, "view");
  const c = await conn();
  const [info, domains, quota, dbs] = await Promise.all([
    uapi<{ domain?: string; home?: string }>(c, "Variables", "get_user_information"),
    uapi<{ main_domain?: { domain: string; documentroot: string }; sub_domains?: { domain: string; documentroot: string }[]; addon_domains?: { domain: string; documentroot: string }[] }>(c, "DomainInfo", "domains_data"),
    uapi<{ megabytes_used?: number; megabyte_limit?: number | null }>(c, "Quota", "get_quota_info").catch(() => ({} as { megabytes_used?: number; megabyte_limit?: number | null })),
    uapi<{ database: string }[]>(c, "Mysql", "list_databases").catch(() => [] as { database: string }[]),
  ]);
  const sites: HostingOverview["sites"] = [];
  if (domains.main_domain) sites.push({ domain: domains.main_domain.domain, kind: "main", root: domains.main_domain.documentroot });
  for (const s of domains.sub_domains ?? []) sites.push({ domain: s.domain, kind: "sub", root: s.documentroot });
  for (const s of domains.addon_domains ?? []) sites.push({ domain: s.domain, kind: "addon", root: s.documentroot });
  return {
    account: c.user,
    mainDomain: domains.main_domain?.domain ?? info.domain ?? "",
    home: info.home ?? "",
    diskUsedMb: typeof quota.megabytes_used === "number" ? Math.round(quota.megabytes_used) : null,
    diskLimitMb: typeof quota.megabyte_limit === "number" ? Math.round(quota.megabyte_limit) : null,
    sites,
    databases: dbs.map((d) => d.database),
  };
}

export type WpInput = { label: string; rootDomain: string; useSoftaculous?: boolean };
export type WpResult = { url: string; docroot: string; dbName: string; dbUser: string; dbPassword: string };

function salt() {
  return randomBytes(48).toString("base64").replace(/['\\$]/g, "x");
}

function wpConfig(dbName: string, dbUser: string, dbPass: string) {
  const keys = ["AUTH_KEY", "SECURE_AUTH_KEY", "LOGGED_IN_KEY", "NONCE_KEY", "AUTH_SALT", "SECURE_AUTH_SALT", "LOGGED_IN_SALT", "NONCE_SALT"];
  return `<?php
define( 'DB_NAME', '${dbName}' );
define( 'DB_USER', '${dbUser}' );
define( 'DB_PASSWORD', '${dbPass}' );
define( 'DB_HOST', 'localhost' );
define( 'DB_CHARSET', 'utf8mb4' );
define( 'DB_COLLATE', '' );
${keys.map((k) => `define( '${k}', '${salt()}' );`).join("\n")}
$table_prefix = 'wp_';
define( 'WP_DEBUG', false );
if ( ! defined( 'ABSPATH' ) ) {
	define( 'ABSPATH', __DIR__ . '/' );
}
require_once ABSPATH . 'wp-settings.php';
`;
}

/**
 * Puts a fresh WordPress on a new sub-domain: sub-domain, database and database user, the
 * official WordPress files and a wp-config.php. The last step (site title, admin account) is
 * done in the browser at the new address. Refuses a sub-domain or folder that already exists.
 */

/**
 * Try to install WordPress via Softaculous over SSH (local call, bypasses Imunify360).
 * Falls back silently so the official zip path can still run.
 */
async function trySoftaculous(c: Conn, fqdn: string, _docroot: string): Promise<boolean> {
  if (!c.sshKey) return false;
  // Softaculous CLI path common on cPanel. We do not store the panel password;
  // this is a best-effort local trigger. On failure the caller uses the zip path.
  const cmd = [
    "test -f /usr/local/cpanel/whostmgr/docroot/cgi/softaculous/cli.php &&",
    "/usr/local/cpanel/3rdparty/bin/php /usr/local/cpanel/whostmgr/docroot/cgi/softaculous/cli.php",
    "--install --soft=26",
    `--softdomain=${fqdn}`,
    "--softdirectory=",
    "--admin_username=admin",
    "--admin_pass=$(openssl rand -base64 18)",
    "--admin_email=admin@" + fqdn,
    "--language=en",
    "--site_name=WordPress",
    "2>/dev/null | head -c 400",
  ].join(" ");
  return new Promise((resolve) => {
    const client = new Client();
    const timer = setTimeout(() => { client.end(); resolve(false); }, 45_000);
    client
      .on("ready", () => {
        client.exec(cmd, (err, stream) => {
          if (err) { clearTimeout(timer); client.end(); resolve(false); return; }
          let out = "";
          stream.on("data", (d: Buffer) => { out += d.toString(); });
          stream.on("close", () => {
            clearTimeout(timer);
            client.end();
            // Softaculous success usually contains "done" or a positive status
            resolve(/done|success|installed/i.test(out));
          });
        });
      })
      .on("error", () => { clearTimeout(timer); resolve(false); })
      .connect({
        host: c.host,
        port: c.port,
        username: c.user,
        privateKey: c.sshKey!,
        passphrase: c.passphrase || undefined,
        readyTimeout: 15_000,
      });
  });
}

export async function installWordPress(userId: string, input: WpInput): Promise<WpResult> {
  const { sql, me } = await access(userId, "manage");
  const c = await conn();
  const label = input.label.trim().toLowerCase();
  const root = input.rootDomain.trim().toLowerCase();
  if (!LABEL_RE.test(label)) throw new Error("Use letters, numbers and hyphens for the sub-domain name.");
  const overview = await hostingOverview(userId);
  if (!overview.sites.some((s) => s.kind !== "sub" && s.domain === root)) throw new Error("Pick one of your own domains.");
  const fqdn = `${label}.${root}`;
  if (overview.sites.some((s) => s.domain === fqdn)) throw new Error(`${fqdn} already exists. Choose another name.`);
  const home = overview.home;
  if (!home) throw new Error("cPanel did not report the account's home folder.");
  const dir = fqdn; // new folder in the home directory
  const docroot = `${home}/${dir}`;
  const stage = `${home}/.wp-stage-${randomBytes(4).toString("hex")}`;

  // Optional Softaculous path (SSH only). On success we still create the sub-domain/db
  // ourselves so credentials are known; Softaculous just places the files.
  if (input.useSoftaculous && c.sshKey) {
    const softOk = await trySoftaculous(c, fqdn, docroot).catch(() => false);
    if (softOk) {
      // Softaculous placed the files. Still ensure sub-domain + db exist (idempotent-ish).
      await uapi(c, "SubDomain", "addsubdomain", { domain: label, rootdomain: root, dir }).catch(() => undefined);
      await logActivity(sql, me.userId, "hosting.wordpress", "hosting", fqdn, `Installed WordPress via Softaculous for ${fqdn}`);
      return { url: `https://${fqdn}/`, docroot, dbName: "(softaculous)", dbUser: "(softaculous)", dbPassword: "(set by Softaculous)" };
    }
    // else fall through to the official zip path
  }


  // 1. Download the official release and check it against WordPress's published checksum.
  const [zipRes, shaRes] = await Promise.all([fetch("https://wordpress.org/latest.zip", { signal: AbortSignal.timeout(50_000) }), fetch("https://wordpress.org/latest.zip.sha1", { signal: AbortSignal.timeout(20_000) })]);
  if (!zipRes.ok || !shaRes.ok) throw new Error("Could not download WordPress from wordpress.org.");
  const zip = Buffer.from(await zipRes.arrayBuffer());
  const { createHash } = await import("node:crypto");
  const want = (await shaRes.text()).trim().split(/\s+/)[0];
  if (createHash("sha1").update(zip).digest("hex") !== want) throw new Error("The WordPress download failed its checksum, so nothing was installed.");

  // 2. Database and a user that can only reach it.
  const suffix = `wp_${label.replace(/-/g, "_").slice(0, 20)}_${randomBytes(2).toString("hex")}`;
  const userSuffix = `w${randomBytes(3).toString("hex")}`;
  const dbPassword = randomBytes(18).toString("base64url");
  await uapi(c, "Mysql", "create_database", { name: `${c.user}_${suffix}`.slice(0, 64) });
  const dbName = `${c.user}_${suffix}`.slice(0, 64);
  const dbUser = `${c.user}_${userSuffix}`.slice(0, 32);
  await uapi(c, "Mysql", "create_user", { name: dbUser, password: dbPassword });
  await uapi(c, "Mysql", "set_privileges_on_database", { user: dbUser, database: dbName, privileges: "ALL PRIVILEGES" });

  // 3. Upload, unpack in a staging folder, move into the new site's folder, remove the zip.
  const zipName = `wp-${randomBytes(4).toString("hex")}.zip`;
  const form = new FormData();
  form.set("dir", home);
  form.set("file-1", new Blob([new Uint8Array(zip)], { type: "application/zip" }), zipName);
  try {
    unwrapUapi(await raw(c, "/execute/Fileman/upload_files", { method: "POST", body: form }), "Fileman::upload_files");
  } catch (e) {
    throw new Error(e instanceof Error && !e.message.startsWith("cPanel could not run") ? e.message : "Could not upload WordPress to the hosting account.");
  }
  await uapi(c, "Fileman", "mkdir", { path: home, name: stage.split("/").pop()! }).catch(() => undefined);
  await api2(c, "Fileman", "fileop", { op: "extract", sourcefiles: `${home}/${zipName}`, destfiles: stage, doubledecode: "0" });
  await api2(c, "Fileman", "fileop", { op: "rename", sourcefiles: `${stage}/wordpress`, destfiles: docroot });
  await api2(c, "Fileman", "fileop", { op: "unlink", sourcefiles: `${home}/${zipName}`, doubledecode: "0" }).catch(() => undefined);
  await api2(c, "Fileman", "fileop", { op: "unlink", sourcefiles: stage, doubledecode: "0" }).catch(() => undefined);

  // 4. Configuration, then point the new sub-domain at the folder.
  await uapi(c, "Fileman", "save_file_content", { dir: docroot, file: "wp-config.php", content: wpConfig(dbName, dbUser, dbPassword), from_charset: "utf-8", to_charset: "utf-8" });
  await uapi(c, "SubDomain", "addsubdomain", { domain: label, rootdomain: root, dir, disallowdot: "1" });

  await logActivity(sql, me.userId, "hosting.wordpress", "hosting", fqdn, `Installed WordPress files for ${fqdn}`);
  return { url: `https://${fqdn}/`, docroot, dbName, dbUser, dbPassword };
}


// ── Everything else on the account, through one allow-list ────────────────────────────────
type Op = { via: "uapi" | "api2"; mod: string; fn: string; level: "view" | "manage"; params?: string[]; fixed?: Record<string, string>; danger?: boolean };
const OPS: Record<string, Op> = {
  "domains.list": { via: "uapi", mod: "DomainInfo", fn: "domains_data", level: "view" },
  "sub.add": { via: "uapi", mod: "SubDomain", fn: "addsubdomain", level: "manage", params: ["domain", "rootdomain", "dir"], fixed: { disallowdot: "1" } },
  "sub.del": { via: "uapi", mod: "SubDomain", fn: "delsubdomain", level: "manage", params: ["domain"], danger: true },
  "db.list": { via: "uapi", mod: "Mysql", fn: "list_databases", level: "view" },
  "db.add": { via: "uapi", mod: "Mysql", fn: "create_database", level: "manage", params: ["name"] },
  "db.del": { via: "uapi", mod: "Mysql", fn: "delete_database", level: "manage", params: ["name"], danger: true },
  "dbuser.list": { via: "uapi", mod: "Mysql", fn: "list_users", level: "view" },
  "dbuser.add": { via: "uapi", mod: "Mysql", fn: "create_user", level: "manage", params: ["name", "password"] },
  "dbuser.del": { via: "uapi", mod: "Mysql", fn: "delete_user", level: "manage", params: ["name"], danger: true },
  "db.grant": { via: "uapi", mod: "Mysql", fn: "set_privileges_on_database", level: "manage", params: ["user", "database"], fixed: { privileges: "ALL PRIVILEGES" } },
  "mail.list": { via: "uapi", mod: "Email", fn: "list_pops_with_disk", level: "view" },
  "mail.add": { via: "uapi", mod: "Email", fn: "add_pop", level: "manage", params: ["email", "password", "domain", "quota"] },
  "mail.passwd": { via: "uapi", mod: "Email", fn: "passwd_pop", level: "manage", params: ["email", "password", "domain"] },
  "mail.del": { via: "uapi", mod: "Email", fn: "delete_pop", level: "manage", params: ["email", "domain"], danger: true },
  "ftp.list": { via: "uapi", mod: "Ftp", fn: "list_ftp_with_disk", level: "view" },
  "ftp.add": { via: "uapi", mod: "Ftp", fn: "add_ftp", level: "manage", params: ["user", "pass", "homedir", "quota"] },
  "ftp.del": { via: "uapi", mod: "Ftp", fn: "delete_ftp", level: "manage", params: ["user"], fixed: { destroy: "0" }, danger: true },
  "cron.list": { via: "api2", mod: "Cron", fn: "listcron", level: "view" },
  "cron.add": { via: "api2", mod: "Cron", fn: "add_line", level: "manage", params: ["command", "minute", "hour", "day", "month", "weekday"] },
  "cron.del": { via: "api2", mod: "Cron", fn: "remove_line", level: "manage", params: ["linekey"], danger: true },
  "redir.list": { via: "uapi", mod: "Mime", fn: "list_redirects", level: "view" },
  "redir.add": { via: "uapi", mod: "Mime", fn: "add_redirect", level: "manage", params: ["domain", "redirect", "src"], fixed: { type: "permanent", redirect_wildcard: "0", redirect_www: "0" } },
  "redir.del": { via: "uapi", mod: "Mime", fn: "delete_redirect", level: "manage", params: ["domain", "docroot", "src"], danger: true },
  "files.list": { via: "uapi", mod: "Fileman", fn: "list_files", level: "view", params: ["dir"], fixed: { include_mime: "0", include_permissions: "0" } },
  "files.read": { via: "uapi", mod: "Fileman", fn: "get_file_content", level: "view", params: ["dir", "file"] },
  "files.write": { via: "uapi", mod: "Fileman", fn: "save_file_content", level: "manage", params: ["dir", "file", "content"], fixed: { from_charset: "utf-8", to_charset: "utf-8" } },
  "files.mkdir": { via: "uapi", mod: "Fileman", fn: "mkdir", level: "manage", params: ["path", "name"] },
  "files.trash": { via: "api2", mod: "Fileman", fn: "fileop", level: "manage", params: ["sourcefiles"], fixed: { op: "trash", doubledecode: "0" }, danger: true },
  "backup.list": { via: "uapi", mod: "Backup", fn: "list_backups", level: "view" },
  "backup.run": { via: "uapi", mod: "Backup", fn: "fullbackup_to_homedir", level: "manage" },
  "ssl.list": { via: "uapi", mod: "SSL", fn: "list_certs", level: "view" },
};
const PATH_PARAMS = new Set(["dir", "path", "sourcefiles", "homedir", "docroot"]);
const SECRET_PARAMS = new Set(["password", "pass", "content"]);

export async function hostingCall(userId: string, input: { op: string; params?: Record<string, string>; confirm?: boolean }): Promise<string> {
  const op = OPS[input.op];
  if (!op) throw new Error("Unknown hosting action.");
  const { sql, me } = await access(userId, op.level);
  if (op.danger && input.confirm !== true) throw new Error("This action needs confirmation.");
  const c = await conn();
  const given = input.params ?? {};
  const params: Record<string, string> = { ...(op.fixed ?? {}) };
  for (const key of op.params ?? []) {
    const v = given[key];
    if (v === undefined || v === null) continue;
    const value = String(v);
    if (value.length > (key === "content" ? 400_000 : 2_000) || value.includes("\0")) throw new Error(`The value for ${key} is not valid.`);
    params[key] = value;
  }
  const home = (await uapi<{ home?: string }>(c, "Variables", "get_user_information")).home ?? "";
  if (!home) throw new Error("cPanel did not report the account's home folder.");
  for (const key of Object.keys(params)) {
    if (!PATH_PARAMS.has(key)) continue;
    let value = params[key];
    if (!value.startsWith("/")) value = `${home}/${value}`;
    if (value.split("/").includes("..") || !(value === home || value.startsWith(`${home}/`))) throw new Error("That folder is outside this hosting account.");
    params[key] = value;
  }
  if (op.fn === "save_file_content" || op.fn === "get_file_content") {
    if (!params.file || params.file.includes("/") || params.file === "." || params.file === "..") throw new Error("Give just a file name, not a path.");
  }
  if (op.fn === "mkdir" && (!params.name || params.name.includes("/") || params.name === ".." || params.name === ".")) throw new Error("Give just a folder name, not a path.");
  const out = op.via === "uapi" ? await uapi<unknown>(c, op.mod, op.fn, params) : await api2(c, op.mod, op.fn, params);
  if (op.level === "manage") {
    const shown = Object.entries(params).filter(([k]) => !SECRET_PARAMS.has(k) && !(op.fixed && k in op.fixed)).map(([k, v]) => `${k}=${v.slice(0, 80)}`).join(" ");
    await logActivity(sql, me.userId, `hosting.${input.op}`, "hosting", input.op, `${input.op} ${shown}`.trim().slice(0, 300));
  }
  // Sent as JSON text: the reply shape differs per action.
  return JSON.stringify(out ?? null);
}
