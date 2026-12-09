import { spawn } from "node:child_process";
import path from "node:path";
import { readDeployment } from "@/lib/deploy-policy";
import type { Sql } from "@/lib/db";
import { getSql } from "@/lib/db";
import { uid } from "@/lib/workspace/pure";
import { archiveBytes, createArchive, removeArchive, restoreArchive } from "./backup-archive.ts";
import { dataRoot } from "./storage.server";
import { str, type Row } from "./kit.server";

function backupsRoot(): string {
  return path.join(dataRoot(), "backups");
}

export async function storeBackup(sql: Sql, userId: string, note: string, kind: "manual" | "daily" | "safety" = "manual") {
  const id = uid("bak");
  const archiveDir = path.join(backupsRoot(), id);
  const deployment = readDeployment();
  const manifest = await createArchive({
    sql,
    storageRoot: deployment.driver === "filesystem" ? dataRoot() : undefined,
    archiveDir,
  });
  if (process.env.DATABASE_URL && deployment.mode !== "preview") {
    await dumpPostgres(path.join(archiveDir, "database.dump")).catch(() => undefined);
  }
  const bytes = await archiveBytes(archiveDir);
  const label = note.trim().slice(0, 200) || (kind === "daily" ? "Daily automatic backup" : "Manual snapshot");
  await sql`
    insert into backup_records (id, created_by, note, size_bytes, payload, location, archive_path, checksum, status, kind)
    values (
      ${id}, ${userId}, ${label}, ${bytes}, ${JSON.stringify({ version: 2 })},
      ${"filesystem"}, ${archiveDir}, ${manifest.checksum}, ${"complete"}, ${kind}
    )
  `;
  const retentionRows = await sql<Row>`select backup_retention from workspace_settings where id = 1`;
  const retention = Math.max(1, Number(retentionRows[0]?.backup_retention ?? 14) || 14);
  const old = await sql<Row>`
    select id, archive_path from backup_records
    where kind <> 'safety'
    order by created_at desc
    offset ${retention}
  `;
  for (const row of old) {
    if (str(row, "archive_path")) await removeArchive(str(row, "archive_path"));
    await sql`delete from backup_records where id = ${str(row, "id")}`;
  }
  return { id, bytes, checksum: manifest.checksum, directory: archiveDir };
}

export async function restoreStoredBackup(sql: Sql, archivePath: string) {
  const deployment = readDeployment();
  await restoreArchive({
    sql,
    storageRoot: deployment.driver === "filesystem" ? dataRoot() : undefined,
    archiveDir: archivePath,
  });
}

function dumpPostgres(file: string): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const child = spawn("pg_dump", ["--format=custom", "--file", file, databaseUrl], { stdio: "ignore" });
    child.on("error", reject);
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error("pg_dump failed"))));
  });
}

let scheduleStarted = false;

export function startBackupSchedule() {
  if (scheduleStarted) return;
  if (readDeployment().mode !== "lan") return;
  scheduleStarted = true;
  const tick = async () => {
    try {
      const sql = await getSql();
      const rows = await sql<Row>`select max(created_at) as latest from backup_records where kind = 'daily'`;
      const latest = rows[0]?.latest ? new Date(String(rows[0].latest)).getTime() : 0;
      if (latest && Date.now() - latest < 20 * 60 * 60 * 1000) return;
      const admin = await sql<Row>`select user_id from members where role = 'super_admin' and status = 'active' order by user_id limit 1`;
      if (!admin[0]) return;
      await storeBackup(sql, str(admin[0], "user_id"), "Daily automatic backup", "daily");
    } catch (error) {
      console.error("[backup] daily backup failed", error);
    }
  };
  const timer = setInterval(() => void tick(), 60 * 60 * 1000);
  timer.unref?.();
  void tick();
}
