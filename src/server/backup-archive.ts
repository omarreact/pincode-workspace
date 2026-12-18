import { createHash } from "node:crypto";
import { mkdir, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { STORAGE_CATEGORIES, storageKey, resolveStoragePath } from "./storage-path.ts";

export interface ArchiveSql {
  query<T = Record<string, unknown>>(text: string, params?: unknown[]): Promise<T[]>;
}

const DELETE_ORDER = [
  "password_resets",
  "message_reactions",
  "messages",
  "typing",
  "channel_members",
  "channels",
  "task_files",
  "task_activity",
  "task_comments",
  "task_dependencies",
  "task_collaborators",
  "tasks",
  "milestones",
  "project_members",
  "project_links",
  "project_infra",
  "document_revisions",
  "documents",
  "file_activity",
  "file_grants",
  "file_shares",
  "file_versions",
  "files",
  "folders",
  "time_entries",
  "notifications",
  "activity",
  "audit_logs",
  "github_events",
  "invites",
  "project_templates",
  "projects",
  "members",
  "verification",
  "session",
  "account",
  "user",
];

const INSERT_ORDER = [...DELETE_ORDER].reverse();
const SELF_COLUMNS: Record<string, string> = {
  tasks: "parent_id",
  documents: "parent_id",
  folders: "parent_id",
};

function ident(name: string): string {
  if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error("Unexpected identifier.");
  return `"${name}"`;
}

function plain(value: unknown): unknown {
  if (typeof value === "bigint") return Number(value);
  if (value instanceof Date) return value.toISOString();
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) return value.toString("base64");
  return value;
}

async function tableExists(sql: ArchiveSql, table: string): Promise<boolean> {
  const rows = await sql.query<{ name: string }>(
    "select table_name as name from information_schema.tables where table_schema = 'public' and table_name = $1",
    [table],
  );
  return rows.length > 0;
}

function sha256Text(value: string): string {
  return createHash("sha256").update(value).digest("hex");
}

function binaryHash(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export type ArchiveManifest = {
  version: 2;
  createdAt: string;
  tables: Record<string, { file: string; sha256: string; rows: number }>;
  blobs: { key: string; sha256: string; bytes: number }[];
  checksum: string;
};

function checksumOf(manifest: Omit<ArchiveManifest, "checksum">): string {
  return sha256Text(JSON.stringify(manifest));
}

export async function createArchive(input: {
  sql: ArchiveSql;
  storageRoot?: string;
  archiveDir: string;
}): Promise<ArchiveManifest> {
  await mkdir(path.join(input.archiveDir, "tables"), { recursive: true });
  const tables: ArchiveManifest["tables"] = {};
  for (const table of INSERT_ORDER) {
    if (!(await tableExists(input.sql, table))) continue;
    const rows = (await input.sql.query(`select * from ${ident(table)}`)).map((row) => {
      const next: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) next[key] = plain(value);
      return next;
    });
    const file = `tables/${table}.json`;
    const body = JSON.stringify(rows);
    await writeFile(path.join(input.archiveDir, file), body);
    tables[table] = { file, sha256: sha256Text(body), rows: rows.length };
  }
  if (await tableExists(input.sql, "workspace_settings")) {
    const rows = (await input.sql.query(`select * from "workspace_settings"`)).map((row) => {
      const next: Record<string, unknown> = {};
      for (const [key, value] of Object.entries(row)) next[key] = plain(value);
      return next;
    });
    const file = "tables/workspace_settings.json";
    const body = JSON.stringify(rows);
    await writeFile(path.join(input.archiveDir, file), body);
    tables.workspace_settings = { file, sha256: sha256Text(body), rows: rows.length };
  }

  const blobs: ArchiveManifest["blobs"] = [];
  if (input.storageRoot) {
    for (const category of STORAGE_CATEGORIES) {
      if (category === "backups" || category === "temporary") continue;
      const dir = path.join(input.storageRoot, category);
      let names: string[] = [];
      try {
        names = await readdir(dir);
      } catch {
        continue;
      }
      for (const name of names) {
        const full = path.join(dir, name);
        const info = await stat(full);
        if (!info.isFile()) continue;
        if (!/^[A-Za-z0-9_-]{6,80}$/.test(name)) continue;
        const key = storageKey(category, name);
        const bytes = await readFile(full);
        const target = path.join(input.archiveDir, "blobs", key);
        await mkdir(path.dirname(target), { recursive: true });
        await writeFile(target, bytes);
        blobs.push({ key, sha256: binaryHash(bytes), bytes: bytes.length });
      }
    }
  }

  const partial = { version: 2 as const, createdAt: new Date().toISOString(), tables, blobs };
  const manifest: ArchiveManifest = { ...partial, checksum: checksumOf(partial) };
  await writeFile(path.join(input.archiveDir, "manifest.json"), JSON.stringify(manifest, null, 2));
  return manifest;
}

export async function readManifest(archiveDir: string): Promise<ArchiveManifest> {
  const manifest = JSON.parse(await readFile(path.join(archiveDir, "manifest.json"), "utf8")) as ArchiveManifest;
  if (manifest.version !== 2) throw new Error("Unsupported backup version.");
  const { checksum, ...partial } = manifest;
  if (checksumOf(partial) !== checksum) throw new Error("Backup manifest checksum does not match.");
  for (const table of Object.values(manifest.tables)) {
    const body = await readFile(path.join(archiveDir, table.file));
    if (sha256Text(body.toString("utf8")) !== table.sha256) throw new Error(`Backup table ${table.file} failed integrity check.`);
  }
  for (const blob of manifest.blobs) {
    const file = path.join(archiveDir, "blobs", blob.key);
    const bytes = await readFile(file);
    if (binaryHash(bytes) !== blob.sha256 || bytes.length !== blob.bytes) {
      throw new Error(`Backup file ${blob.key} failed integrity check.`);
    }
  }
  return manifest;
}

export async function restoreArchive(input: {
  sql: ArchiveSql;
  storageRoot?: string;
  archiveDir: string;
}): Promise<ArchiveManifest> {
  const manifest = await readManifest(input.archiveDir);
  await input.sql.query("begin");
  try {
    for (const table of DELETE_ORDER) {
      if (!manifest.tables[table]) continue;
      if (!(await tableExists(input.sql, table))) continue;
      await input.sql.query(`delete from ${ident(table)}`);
    }
    for (const table of INSERT_ORDER) {
      const entry = manifest.tables[table];
      if (!entry) continue;
      const rows = JSON.parse(await readFile(path.join(input.archiveDir, entry.file), "utf8")) as Record<string, unknown>[];
      const self = SELF_COLUMNS[table];
      for (const row of rows) {
        const payload = { ...row };
        if (self) payload[self] = null;
        await insertRow(input.sql, table, payload);
      }
      if (self) {
        for (const row of rows) {
          const parent = row[self];
          if (!parent) continue;
          const id = row.id;
          await input.sql.query(`update ${ident(table)} set ${ident(self)} = $1 where ${ident("id")} = $2`, [parent, id]);
        }
      }
    }
    const settings = manifest.tables.workspace_settings;
    if (settings) {
      const rows = JSON.parse(await readFile(path.join(input.archiveDir, settings.file), "utf8")) as Record<string, unknown>[];
      for (const row of rows) {
        const existing = await input.sql.query(`select id from "workspace_settings" where id = $1`, [row.id]);
        if (existing[0]) {
          const assignments = Object.keys(row)
            .filter((key) => key !== "id")
            .map((key, index) => `${ident(key)} = $${index + 2}`);
          if (assignments.length) {
            await input.sql.query(
              `update "workspace_settings" set ${assignments.join(", ")} where id = $1`,
              [row.id, ...Object.keys(row).filter((key) => key !== "id").map((key) => row[key])],
            );
          }
        } else {
          await insertRow(input.sql, "workspace_settings", row);
        }
      }
    }
    await input.sql.query("commit");
  } catch (error) {
    try {
      await input.sql.query("rollback");
    } catch {
      // keep the original failure
    }
    throw error;
  }

  if (input.storageRoot) {
    for (const blob of manifest.blobs) {
      const bytes = await readFile(path.join(input.archiveDir, "blobs", blob.key));
      const target = resolveStoragePath(input.storageRoot, blob.key);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, bytes);
    }
  }
  return manifest;
}

async function insertRow(sql: ArchiveSql, table: string, row: Record<string, unknown>): Promise<void> {
  const keys = Object.keys(row).filter((key) => row[key] !== undefined);
  if (!keys.length) return;
  const columns = keys.map(ident).join(", ");
  const values = keys.map((_, index) => `$${index + 1}`).join(", ");
  await sql.query(`insert into ${ident(table)} (${columns}) values (${values})`, keys.map((key) => row[key]));
}

export async function removeArchive(archiveDir: string): Promise<void> {
  await rm(archiveDir, { recursive: true, force: true });
}

export async function archiveBytes(archiveDir: string): Promise<number> {
  return directoryBytes(archiveDir);
}

async function directoryBytes(dir: string): Promise<number> {
  let total = 0;
  let names: string[] = [];
  try {
    names = await readdir(dir);
  } catch {
    return 0;
  }
  for (const name of names) {
    const full = path.join(dir, name);
    const info = await stat(full);
    if (info.isDirectory()) total += await directoryBytes(full);
    else total += info.size;
  }
  return total;
}
