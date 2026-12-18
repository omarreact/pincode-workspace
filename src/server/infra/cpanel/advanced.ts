import { z } from "zod";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import { auditedCpanelWrite, cpanelStatus, invoke } from "@/server/infra/cpanel/service";
import { safeSitePath, validDatabase, validHost } from "@/server/infra/cpanel/policy";

const fullDatabase = z.string().min(3).max(64).regex(/^[a-zA-Z0-9_]+$/);
const name = z.string().min(1).max(64).regex(/^[a-zA-Z0-9_.-]+$/);
const domain = z.string().min(4).max(253).refine(validHost, "Invalid domain");
const password = z.string().min(16).max(256);
const path = z.string().min(1).max(500);
const confirmation = z.string().max(600);
const backup = z.literal(true);
const strict = <T extends z.ZodRawShape>(shape: T) => z.object(shape).strict();

export const advancedOperationSchema = z.discriminatedUnion("action", [
  strict({ action: z.literal("save_file"), path, content: z.string().max(65_000), backupVerified: backup, confirmation }),
  strict({ action: z.literal("trash_file"), path, backupVerified: backup, confirmation }),
  strict({ action: z.literal("rename_file"), path, destination: path, confirmation }),
  strict({ action: z.literal("create_db_user"), username: fullDatabase, password, confirmation }),
  strict({ action: z.literal("delete_db_user"), username: fullDatabase, backupVerified: backup, confirmation }),
  strict({ action: z.literal("grant_db_user"), username: fullDatabase, database: fullDatabase,
    privileges: z.enum(["ALL PRIVILEGES", "SELECT", "SELECT,INSERT,UPDATE,DELETE"]), confirmation }),
  strict({ action: z.literal("create_ftp"), username: name, domain, password, homedir: path, confirmation }),
  strict({ action: z.literal("delete_ftp"), username: z.string().email().max(254), backupVerified: backup, confirmation }),
  strict({ action: z.literal("create_email"), username: name, domain, password, confirmation }),
  strict({ action: z.literal("delete_email"), username: name, domain, backupVerified: backup, confirmation }),
]);
export type AdvancedOperation = z.infer<typeof advancedOperationSchema>;

const editableExt = /\.(?:txt|md|html?|css|scss|js|jsx|ts|tsx|json|xml|yaml|yml|php|sql|svg|ini)$/i;
const uploadExt = /\.(?:jpg|jpeg|png|gif|webp|avif|svg|ico|pdf|txt|md|html?|css|js|json|xml|zip|php)$/i;
const blocked = new Set([".env", ".htaccess", ".user.ini", "wp-config.php", ".htpasswd", "config.php", "private_access_key.txt"]);

function checkedPath(relative: string, opts?: { edit?: boolean; file?: boolean }): string {
  const value = safeSitePath(relative, cpanelStatus().roots);
  if (!value) throw new ControlPlaneError(400, "invalid_path", "Outside approved document roots");
  const segments = value.toLowerCase().split("/");
  if (segments.some(segment => blocked.has(segment) || segment.startsWith(".ssh") ||
      segment === ".git" || segment === "vendor" || segment === "node_modules"))
    throw new ControlPlaneError(403, "protected_path", "Protected files or directories cannot be accessed");
  const basename = relative.split("/").at(-1) || "";
  if (opts?.file && relative === cpanelStatus().roots.find(root => root === relative))
    throw new ControlPlaneError(403, "protected_root", "Website roots cannot be modified");
  if (opts?.edit && !editableExt.test(basename))
    throw new ControlPlaneError(400, "file_type", "Only supported text file types can be edited");
  return value;
}

function fileParams(relative: string) {
  const parts = relative.split("/");
  return { dir: parts.slice(0, -1).join("/"), file: parts[parts.length - 1] };
}
function expect(expected: string, provided: string) {
  if (expected !== provided) throw new ControlPlaneError(409, "confirmation", "Type the exact confirmation phrase");
}
function validUser(value: string) {
  const account = cpanelStatus().account;
  if (!account || !validDatabase(value, account))
    throw new ControlPlaneError(400, "database_user", "Database user must belong to the connected account");
}
function normalTarget(operation: AdvancedOperation): string {
  switch (operation.action) {
    case "save_file": case "trash_file": case "rename_file": return operation.path;
    case "create_db_user": case "delete_db_user": case "grant_db_user": return operation.username;
    case "create_ftp": return operation.username + "@" + operation.domain;
    case "delete_ftp": return operation.username;
    case "create_email": case "delete_email": return operation.username + "@" + operation.domain;
  }
}

export async function readCpanelTextFile(relative: string): Promise<{ path: string; content: string }> {
  const allowed = checkedPath(relative, { edit: true, file: true });
  const { dir, file } = fileParams(allowed);
  const response = await invoke("readFile", { dir, file });
  const data = response as Record<string, unknown> | string | null;
  const content = typeof data === "string" ? data :
    data && typeof data === "object" ? (typeof data.content === "string" ? data.content : null) : null;
  if (content === null || content === undefined)
    throw new ControlPlaneError(502, "cpanel_response", "File content unavailable or unsupported");
  if (content.length > 100_000) throw new ControlPlaneError(413, "file_too_large", "Use an external editor for files larger than 100 KB");
  return { path: allowed, content };
}

export async function performAdvancedOperation(op: AdvancedOperation, actor: string) {
  const target = normalTarget(op);
  expect((op.action === "trash_file" || op.action === "delete_db_user" ||
    op.action === "delete_ftp" || op.action === "delete_email" ? "DELETE " :
    op.action === "save_file" ? "SAVE " :
    op.action === "rename_file" ? "RENAME " :
    op.action === "grant_db_user" ? "GRANT " : "CREATE ") + target, op.confirmation);

  switch (op.action) {
    case "save_file": {
      const p = checkedPath(op.path, { edit: true, file: true });
      if (op.content.length > 65_000) throw new ControlPlaneError(413, "file_too_large", "File too large");
      return auditedCpanelWrite("saveFile", { ...fileParams(p), content: op.content, charset: "utf-8" },
        actor, op.action, p);
    }
    case "trash_file": {
      const p = checkedPath(op.path, { file: true });
      // Never permit recursive deletion through this endpoint; only named files.
      if (!editableExt.test(p) && !uploadExt.test(p))
        throw new ControlPlaneError(400, "file_type", "Only individual allowlisted files may be trashed");
      return auditedCpanelWrite("trashFile", { path: p }, actor, op.action, p, true);
    }
    case "rename_file": {
      const source = checkedPath(op.path, { file: true });
      const destination = checkedPath(op.destination, { file: true });
      if (source.split("/")[0] !== destination.split("/")[0])
        throw new ControlPlaneError(400, "different_root", "Cross-root moves are not supported");
      if (!editableExt.test(source) && !uploadExt.test(source))
        throw new ControlPlaneError(400, "file_type", "Unsupported file type");
      return auditedCpanelWrite("renameFile", { source, dest: destination }, actor, op.action, source + " → " + destination);
    }
    case "create_db_user":
      validUser(op.username);
      return auditedCpanelWrite("createDbUser", { name: op.username, password: op.password }, actor, op.action, target);
    case "delete_db_user":
      validUser(op.username);
      return auditedCpanelWrite("deleteDbUser", { name: op.username }, actor, op.action, target, true);
    case "grant_db_user":
      validUser(op.username);
      validUser(op.database);
      return auditedCpanelWrite("grantDbUser",
        { user: op.username, database: op.database, privileges: op.privileges }, actor, op.action, target);
    case "create_ftp": {
      const home = checkedPath(op.homedir);
      return auditedCpanelWrite("createFtp",
        { user: op.username, pass: op.password, domain: op.domain, homedir: home },
        actor, op.action, target);
    }
    case "delete_ftp": {
      const main = cpanelStatus().account;
      if (op.username.split("@")[0] === main) throw new ControlPlaneError(403, "protected_account", "Main account cannot be deleted");
      return auditedCpanelWrite("deleteFtp", { user: op.username, destroy: "0" }, actor, op.action, target, true);
    }
    case "create_email":
      return auditedCpanelWrite("createEmail", { email: op.username, domain: op.domain,
        password: op.password, send_welcome_email: "0" }, actor, op.action, target);
    case "delete_email":
      return auditedCpanelWrite("deleteEmail", { email: op.username, domain: op.domain }, actor, op.action, target, true);
  }
}

export async function uploadCpanelFile(
  relativeDir: string, file: File, actor: string,
  confirmed: string,
) {
  const dir = checkedPath(relativeDir);
  if (file.size <= 0 || file.size > 5_000_000)
    throw new ControlPlaneError(413, "file_size", "Upload must be between 1 byte and 5 MB");
  if (!/^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,126}$/.test(file.name) || !uploadExt.test(file.name) ||
      blocked.has(file.name.toLowerCase()))
    throw new ControlPlaneError(400, "file_name", "Unsupported upload filename");
  expect("UPLOAD " + file.name, confirmed);
  // Prevent overwriting an existing upload. Recheck the provider directory first.
  const account = cpanelStatus().account;
  const present = await invoke("files", { dir: "/home/" + account + "/" + dir, show_hidden: "1" });
  if (!Array.isArray(present))
    throw new ControlPlaneError(502, "cpanel_response", "Cannot verify destination contents");
  if (present.some(value => value && typeof value === "object" &&
      String((value as Record<string, unknown>).file || (value as Record<string, unknown>).name || "").toLowerCase() === file.name.toLowerCase()))
    throw new ControlPlaneError(409, "file_exists", "Destination file exists. Rename it or back it up before uploading");
  const body = new FormData();
  body.set("dir", dir);
  body.set("overwrite", "0");
  body.set("file-1", file, file.name);
  return auditedCpanelWrite("uploadFiles", {}, actor, "upload_file", dir + "/" + file.name, false, body);
}
