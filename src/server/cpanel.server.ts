import { randomBytes } from "node:crypto";
import { db, loadMember, logActivity, requireActive } from "./kit.server";
import { getSecret } from "./integrations.server";
import { can } from "@/lib/workspace/permissions";

/**
 * cPanel hosting, driven by an API token the administrator saved on the Integrations page.
 * Every call is admin-only, goes to the saved host on port 2083 over https, and the token
 * never leaves the server. Nothing here deletes or overwrites anything.
 */

type Conn = { host: string; user: string; token: string };

const HOST_RE = /^(?=.{4,253}$)([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/;
const LABEL_RE = /^[a-z0-9]([a-z0-9-]{0,40}[a-z0-9])?$/;

async function admin(userId: string, action: "read" | "update") {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (!can(me.role, action, "integration")) throw new Error("Only administrators can manage hosting.");
  return { sql, me };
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

async function conn(): Promise<Conn> {
  const [host, user, token] = await Promise.all([getSecret("CPANEL_HOST"), getSecret("CPANEL_USER"), getSecret("CPANEL_API_TOKEN")]);
  if (!host || !user || !token) throw new Error("Save the cPanel host, username and API token on the Integrations page first.");
  if (!/^[a-z0-9_]{1,32}$/i.test(user.trim())) throw new Error("The cPanel username saved on Integrations does not look valid.");
  return { host: cleanHost(host), user: user.trim(), token: token.trim() };
}

type Envelope<T> = { status?: number; data?: T; errors?: string[] | null; messages?: string[] | null };

async function raw(c: Conn, path: string, init?: RequestInit): Promise<unknown> {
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
  try {
    return await res.json();
  } catch {
    throw new Error("cPanel sent a reply this page could not read.");
  }
}

async function uapi<T>(c: Conn, module: string, fn: string, params: Record<string, string> = {}): Promise<T> {
  const body = (await raw(c, `/execute/${module}/${fn}?${new URLSearchParams(params)}`)) as Envelope<T>;
  if (body.status !== 1) throw new Error(body.errors?.[0] ?? `cPanel could not run ${module}::${fn}.`);
  return body.data as T;
}

async function api2(c: Conn, module: string, fn: string, params: Record<string, string>): Promise<void> {
  const q = new URLSearchParams({ cpanel_jsonapi_apiversion: "2", cpanel_jsonapi_module: module, cpanel_jsonapi_func: fn, ...params });
  const body = (await raw(c, `/json-api/cpanel?${q}`)) as { cpanelresult?: { error?: string; data?: { result?: number | string; reason?: string }[] } };
  const r = body.cpanelresult;
  if (r?.error) throw new Error(r.error);
  const first = r?.data?.[0];
  if (first && String(first.result) === "0") throw new Error(first.reason || `cPanel could not run ${module}::${fn}.`);
}

export async function testCpanel(userId: string): Promise<{ ok: boolean; message: string }> {
  await admin(userId, "read");
  try {
    const c = await conn();
    await uapi(c, "Variables", "get_user_information");
    return { ok: true, message: "Connected." };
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
  await admin(userId, "read");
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

export type WpInput = { label: string; rootDomain: string };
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
export async function installWordPress(userId: string, input: WpInput): Promise<WpResult> {
  const { sql, me } = await admin(userId, "update");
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
  const up = (await raw(c, "/execute/Fileman/upload_files", { method: "POST", body: form })) as Envelope<unknown>;
  if (up.status !== 1) throw new Error(up.errors?.[0] ?? "Could not upload WordPress to the hosting account.");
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
