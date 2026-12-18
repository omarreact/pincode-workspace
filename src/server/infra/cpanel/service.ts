import { acquireInfraLock, listCpanelAudit, recordCpanel } from "@/server/infra/cpanel/audit.server";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import { allowedRoots, safeSitePath, validAccount, validDatabase, validHost } from "@/server/infra/cpanel/policy";

const operations = {
  domains: ["DomainInfo", "list_domains"],
  domainDetails: ["DomainInfo", "domains_data"],
  databases: ["Mysql", "list_databases"],
  databaseUsers: ["Mysql", "list_users"],
  ftp: ["Ftp", "list_ftp"],
  email: ["Email", "list_pops"],
  files: ["Fileman", "list_files"],
  createDatabase: ["Mysql", "create_database"],
  deleteDatabase: ["Mysql", "delete_database"],
  readFile: ["Fileman", "get_file_content"],
  saveFile: ["Fileman", "save_file_content"],
  trashFile: ["Fileman", "trash_file"],
  renameFile: ["Fileman", "rename_file"],
  uploadFiles: ["Fileman", "upload_files"],
  createDbUser: ["Mysql", "create_user"],
  deleteDbUser: ["Mysql", "delete_user"],
  grantDbUser: ["Mysql", "set_privileges_on_database"],
  createFtp: ["Ftp", "add_ftp"],
  deleteFtp: ["Ftp", "delete_ftp"],
  createEmail: ["Email", "add_pop"],
  deleteEmail: ["Email", "delete_pop"],
  sslHosts: ["SSL", "installed_hosts"],
  usage: ["ResourceUsage", "get_usages"],
  backups: ["Backup", "list_backups"],
  backupProgress: ["BackupInfo", "progress"],
  startBackup: ["Backup", "fullbackup_to_homedir"],
} as const;

type Operation = keyof typeof operations;
export type CpanelSection = { data: unknown | null; error: string | null };
export type CpanelInventory = {
  configured: boolean;
  writesEnabled: boolean;
  destructiveEnabled: boolean;
  backupEnabled: boolean;
  account: string | null;
  checkedAt: string;
  roots: string[];
  sections: Record<"domains" | "domainDetails" | "databases" | "databaseUsers" | "ftp" | "email" | "sslHosts" | "usage" | "backups" | "backupProgress", CpanelSection>;
};

function configuration() {
  const host = process.env.CPANEL_API_HOST?.trim() || "";
  const username = process.env.CPANEL_API_USERNAME?.trim() || "";
  const token = process.env.CPANEL_API_TOKEN?.trim() || "";
  const roots = allowedRoots(process.env.CPANEL_DOCUMENT_ROOTS);
  return {
    host, username, token, roots,
    configured: Boolean(validHost(host) && validAccount(username) && token.length >= 20),
    writesEnabled: process.env.CPANEL_WRITES_ENABLED === "true",
    destructiveEnabled: process.env.CPANEL_DESTRUCTIVE_ENABLED === "true",
    backupEnabled: process.env.CPANEL_BACKUP_WRITES_ENABLED === "true",
  };
}

export function cpanelStatus() {
  const c = configuration();
  return { configured: c.configured, writesEnabled: c.writesEnabled,
    destructiveEnabled: c.destructiveEnabled, backupEnabled: c.backupEnabled, account: c.configured ? c.username : null, roots: c.roots };
}

export async function invoke(op: Operation, params: Record<string, string> = {}, options: { mutate?: boolean; multipart?: FormData } = {}): Promise<unknown> {
  const c = configuration();
  if (!c.configured) throw new ControlPlaneError(503, "cpanel_unconfigured", "cPanel connection has not been configured");
  const [moduleName, functionName] = operations[op];
  const endpoint = new URL("https://" + c.host + ":2083/execute/" + moduleName + "/" + functionName);
  if (!options.mutate && !options.multipart) for (const [key, value] of Object.entries(params)) endpoint.searchParams.set(key, value);
  const body = options.multipart ?? (options.mutate ? new URLSearchParams(params) : undefined);
  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: body ? "POST" : "GET",
      body,
      headers: { Authorization: "cpanel " + c.username + ":" + c.token, Accept: "application/json" },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new ControlPlaneError(502, "cpanel_network", "cPanel server unavailable");
  }
  if (!response.ok) {
    // Never send upstream response bodies or headers to the browser: they may include credentials.
    throw new ControlPlaneError(502, "cpanel_http", "cPanel operation was rejected by the server");
  }
  let payload: unknown;
  // Limit upstream response sizes, including returned file content.
  const size = Number(response.headers.get("content-length") || "0");
  if (size > 1_500_000) throw new ControlPlaneError(502, "cpanel_response_size", "Provider response too large");
  try {
    const raw = await response.text();
    if (raw.length > 1_500_000) throw new Error("Oversize response");
    payload = JSON.parse(raw);
  }
  catch { throw new ControlPlaneError(502, "cpanel_response", "Invalid cPanel response"); }
  if (!payload || typeof payload !== "object" || !("result" in payload)) {
    throw new ControlPlaneError(502, "cpanel_response", "Unsupported cPanel response");
  }
  const result: unknown = (payload as { result: unknown }).result;
  if (!result || typeof result !== "object" || !("status" in result) ||
      ![1, "1", true].includes((result as { status: unknown }).status as never)) {
    throw new ControlPlaneError(502, "cpanel_failed", "cPanel declined the requested operation");
  }
  return (result as { data?: unknown }).data ?? null;
}

function redactInventory(value: unknown, depth = 0): unknown {
  if (depth > 5) return "[nested data omitted]";
  if (Array.isArray(value)) return value.slice(0, 250).map(item => redactInventory(item, depth + 1));
  if (!value || typeof value !== "object") return typeof value === "string" ? value.slice(0, 1000) : value;
  const output: Record<string, unknown> = {};
  for (const [key, item] of Object.entries(value).slice(0, 100)) {
    // Never return private-key bodies, password hashes, tokens, keys or configuration secrets.
    if (/pass(word)?|secret|token|private|hash|pem|cert(ificate)?_?(?:body|data|text)|^key$|^content$/i.test(key)) continue;
    output[key] = redactInventory(item, depth + 1);
  }
  return output;
}

const sections = ["domains", "domainDetails", "databases", "databaseUsers", "ftp", "email", "sslHosts", "usage", "backups", "backupProgress"] as const;
export async function getCpanelInventory(): Promise<CpanelInventory> {
  const state = cpanelStatus();
  const result = {} as CpanelInventory["sections"];
  if (!state.configured) {
    for (const item of sections) result[item] = { data: null, error: "Configure server-only credentials to connect" };
  } else {
    const responses = await Promise.allSettled(sections.map(item => invoke(item)));
    sections.forEach((item, index) => {
      const response = responses[index];
      result[item] = response.status === "fulfilled"
        ? { data: redactInventory(response.value), error: null }
        : { data: null, error: "This cPanel feature is unavailable" };
    });
  }
  return { ...state, checkedAt: new Date().toISOString(), sections: result };
}

export async function listCpanelFiles(relativePath: string) {
  const state = cpanelStatus();
  const path = safeSitePath(relativePath, state.roots);
  if (!path) throw new ControlPlaneError(400, "invalid_path", "Select a configured website directory");
  const data = await invoke("files", { dir: "/home/" + state.account + "/" + path, show_hidden: "1" });
  if (!Array.isArray(data)) throw new ControlPlaneError(502, "cpanel_response", "Unexpected file-list response");
  // Never read file contents or credentials; only file and directory metadata.
  return { path, entries: data.slice(0, 500).map(entry => {
    const item = entry && typeof entry === "object" ? entry as Record<string, unknown> : {};
    return {
      name: String(item.file || item.name || "").slice(0, 255),
      type: String(item.type || "file").slice(0, 30),
      size: typeof item.size === "number" ? item.size : Number(item.size) || 0,
      modified: item.mtime ? String(item.mtime).slice(0, 40) : null,
    };
  }), truncated: data.length > 500 };
}

/** All provider writes require a durable audit ledger (the shared Postgres activity log). */
const auditLog = {
  async lpush(_key: string, entry: string) {
    const { stage, ...event } = JSON.parse(entry) as { stage: "requested" | "provider_accepted" | "unverified"; actor: string; action: string; target: string; at: string };
    await recordCpanel(event, stage);
  },
};
function auditStore() { return auditLog; }

export async function changeDatabase(input: { action: "create_database" | "delete_database"; database: string },
  actor: string) {
  const c = configuration();
  if (!c.configured) throw new ControlPlaneError(503, "cpanel_unconfigured", "Connect the cPanel account first");
  if (!c.writesEnabled) throw new ControlPlaneError(503, "writes_disabled", "Hosting changes are disabled");
  if (input.action === "delete_database" && !c.destructiveEnabled)
    throw new ControlPlaneError(503, "destructive_disabled", "Destructive hosting changes are disabled");
  if (!validDatabase(input.database, c.username))
    throw new ControlPlaneError(400, "invalid_database", "Database name must belong to this cPanel account");
  const log = auditStore();
  const event = { actor, action: input.action, target: input.database, at: new Date().toISOString() };
  // Persist intent before the provider call; if auditing fails, no change is made.
  try { await log.lpush("cpanel:audit:v1", JSON.stringify({ ...event, stage: "requested" })); }
  catch { throw new ControlPlaneError(503, "audit_unavailable", "Unable to record operation; no hosting changes were made"); }
  try {
    await invoke(input.action === "create_database" ? "createDatabase" : "deleteDatabase",
      { name: input.database });
    try { await log.lpush("cpanel:audit:v1", JSON.stringify({ ...event, stage: "provider_accepted" })); }
    catch { /* Request already reached provider. The intent entry is retained. */ }
    return { accepted: true, action: input.action, database: input.database };
  } catch (error) {
    try { await log.lpush("cpanel:audit:v1", JSON.stringify({ ...event, stage: "unverified" })); }
    catch { /* The intent entry remains for manual reconciliation. */ }
    throw error;
  }
}


/**
 * Audited UAPI mutation: fail closed if credentials, write gates or
 * durable intent logging are unavailable. Never record passwords or file bodies.
 */
export async function auditedCpanelWrite(
  operation: Operation,
  params: Record<string, string>,
  actor: string,
  action: string,
  target: string,
  destructive = false,
  multipart?: FormData,
) {
  const c = configuration();
  if (!c.configured) throw new ControlPlaneError(503, "cpanel_unconfigured", "Connect your cPanel account first");
  if (!c.writesEnabled) throw new ControlPlaneError(503, "writes_disabled", "Hosting writes are disabled");
  if (destructive && !c.destructiveEnabled)
    throw new ControlPlaneError(503, "destructive_disabled", "Destructive hosting changes are disabled");
  const ledger = auditStore();
  const event = { actor, action, target, at: new Date().toISOString() };
  try { await ledger.lpush("cpanel:audit:v1", JSON.stringify({ ...event, stage: "requested" })); }
  catch { throw new ControlPlaneError(503, "audit_unavailable", "Audit store unavailable; no provider call was made"); }
  try {
    const data = await invoke(operation, params, { mutate: !multipart, multipart });
    try { await ledger.lpush("cpanel:audit:v1", JSON.stringify({ ...event, stage: "provider_accepted" })); }
    catch { /* First record already durable; provider response must be reconciled. */ }
    return { accepted: true, action, target, data: data === null ? null : "provider_accepted" };
  } catch (error) {
    try { await ledger.lpush("cpanel:audit:v1", JSON.stringify({ ...event, stage: "unverified" })); }
    catch { /* Original audit intent preserved. */ }
    throw error;
  }
}

export async function getCpanelAudit() {
  try {
    return { events: await listCpanelAudit() };
  } catch {
    throw new ControlPlaneError(503, "audit_unavailable", "Audit history is unavailable");
  }
}


export async function startFullCpanelBackup(actor: string, confirmation: string) {
  const c = configuration();
  if (!c.configured) throw new ControlPlaneError(503, "cpanel_unconfigured", "Connect the hosting account first");
  if (process.env.CPANEL_BACKUP_WRITES_ENABLED !== "true")
    throw new ControlPlaneError(503, "backup_disabled", "Backup creation is disabled until disk and recovery checks pass");
  if (confirmation !== "BACKUP " + c.username)
    throw new ControlPlaneError(409, "confirmation", "Type the full backup confirmation phrase");
  // Starting the same backup repeatedly can exhaust the user's hosting quota.
  let acquired = false;
  try {
    acquired = await acquireInfraLock("cpanel:backup:lock:v1:" + c.username, actor, 3600);
  } catch {
    throw new ControlPlaneError(503, "audit_unavailable", "Durable backup lock is unavailable");
  }
  if (!acquired) throw new ControlPlaneError(409, "backup_locked",
    "A backup was recently requested. Review backup status before trying again");
  // On failure the lock is kept until its TTL, to prevent repeated account backup requests on ambiguous timeouts.
  const result = await auditedCpanelWrite("startBackup", { homedir: "include" },
    actor, "start_full_backup", c.username);
  return { ...result, message: "Backup requested; completion and external storage are not yet verified" };
}
