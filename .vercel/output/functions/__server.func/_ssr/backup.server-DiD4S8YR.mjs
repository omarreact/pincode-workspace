import { a as getSql, c as readDeployment } from "./db-DvjccJjn.mjs";
import { y as uid } from "./pure-CVtbND6U.mjs";
import { k as str } from "./kit.server-CcldLS29.mjs";
import { a as dataRoot, f as storageKey, t as STORAGE_CATEGORIES, u as resolveStoragePath } from "./storage.server-Bz1UEQiH.mjs";
import { createHash } from "node:crypto";
import path from "node:path";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import { spawn } from "node:child_process";
//#region node_modules/.nitro/vite/services/ssr/assets/backup.server-DiD4S8YR.js
var DELETE_ORDER = [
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
	"user"
];
var INSERT_ORDER = [...DELETE_ORDER].reverse();
var SELF_COLUMNS = {
	tasks: "parent_id",
	documents: "parent_id",
	folders: "parent_id"
};
function ident(name) {
	if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) throw new Error("Unexpected identifier.");
	return `"${name}"`;
}
function plain(value) {
	if (typeof value === "bigint") return Number(value);
	if (value instanceof Date) return value.toISOString();
	if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) return value.toString("base64");
	return value;
}
async function tableExists(sql, table) {
	return (await sql.query("select table_name as name from information_schema.tables where table_schema = 'public' and table_name = $1", [table])).length > 0;
}
function sha256Text(value) {
	return createHash("sha256").update(value).digest("hex");
}
function binaryHash(bytes) {
	return createHash("sha256").update(bytes).digest("hex");
}
function checksumOf(manifest) {
	return sha256Text(JSON.stringify(manifest));
}
async function createArchive(input) {
	await mkdir(path.join(input.archiveDir, "tables"), { recursive: true });
	const tables = {};
	for (const table of INSERT_ORDER) {
		if (!await tableExists(input.sql, table)) continue;
		const rows = (await input.sql.query(`select * from ${ident(table)}`)).map((row) => {
			const next = {};
			for (const [key, value] of Object.entries(row)) next[key] = plain(value);
			return next;
		});
		const file = `tables/${table}.json`;
		const body = JSON.stringify(rows);
		await writeFile(path.join(input.archiveDir, file), body);
		tables[table] = {
			file,
			sha256: sha256Text(body),
			rows: rows.length
		};
	}
	if (await tableExists(input.sql, "workspace_settings")) {
		const rows = (await input.sql.query(`select * from "workspace_settings"`)).map((row) => {
			const next = {};
			for (const [key, value] of Object.entries(row)) next[key] = plain(value);
			return next;
		});
		const file = "tables/workspace_settings.json";
		const body = JSON.stringify(rows);
		await writeFile(path.join(input.archiveDir, file), body);
		tables.workspace_settings = {
			file,
			sha256: sha256Text(body),
			rows: rows.length
		};
	}
	const blobs = [];
	if (input.storageRoot) for (const category of STORAGE_CATEGORIES) {
		if (category === "backups" || category === "temporary") continue;
		const dir = path.join(input.storageRoot, category);
		let names = [];
		try {
			names = await readdir(dir);
		} catch {
			continue;
		}
		for (const name of names) {
			const full = path.join(dir, name);
			if (!(await stat(full)).isFile()) continue;
			if (!/^[A-Za-z0-9_-]{6,80}$/.test(name)) continue;
			const key = storageKey(category, name);
			const bytes = await readFile(full);
			const target = path.join(input.archiveDir, "blobs", key);
			await mkdir(path.dirname(target), { recursive: true });
			await writeFile(target, bytes);
			blobs.push({
				key,
				sha256: binaryHash(bytes),
				bytes: bytes.length
			});
		}
	}
	const partial = {
		version: 2,
		createdAt: (/* @__PURE__ */ new Date()).toISOString(),
		tables,
		blobs
	};
	const manifest = {
		...partial,
		checksum: checksumOf(partial)
	};
	await writeFile(path.join(input.archiveDir, "manifest.json"), JSON.stringify(manifest, null, 2));
	return manifest;
}
async function readManifest(archiveDir) {
	const manifest = JSON.parse(await readFile(path.join(archiveDir, "manifest.json"), "utf8"));
	if (manifest.version !== 2) throw new Error("Unsupported backup version.");
	const { checksum, ...partial } = manifest;
	if (checksumOf(partial) !== checksum) throw new Error("Backup manifest checksum does not match.");
	for (const table of Object.values(manifest.tables)) if (sha256Text((await readFile(path.join(archiveDir, table.file))).toString("utf8")) !== table.sha256) throw new Error(`Backup table ${table.file} failed integrity check.`);
	for (const blob of manifest.blobs) {
		const file = path.join(archiveDir, "blobs", blob.key);
		const bytes = await readFile(file);
		if (binaryHash(bytes) !== blob.sha256 || bytes.length !== blob.bytes) throw new Error(`Backup file ${blob.key} failed integrity check.`);
	}
	return manifest;
}
async function restoreArchive(input) {
	const manifest = await readManifest(input.archiveDir);
	await input.sql.query("begin");
	try {
		for (const table of DELETE_ORDER) {
			if (!manifest.tables[table]) continue;
			if (!await tableExists(input.sql, table)) continue;
			await input.sql.query(`delete from ${ident(table)}`);
		}
		for (const table of INSERT_ORDER) {
			const entry = manifest.tables[table];
			if (!entry) continue;
			const rows = JSON.parse(await readFile(path.join(input.archiveDir, entry.file), "utf8"));
			const self = SELF_COLUMNS[table];
			for (const row of rows) {
				const payload = { ...row };
				if (self) payload[self] = null;
				await insertRow(input.sql, table, payload);
			}
			if (self) for (const row of rows) {
				const parent = row[self];
				if (!parent) continue;
				const id = row.id;
				await input.sql.query(`update ${ident(table)} set ${ident(self)} = $1 where ${ident("id")} = $2`, [parent, id]);
			}
		}
		const settings = manifest.tables.workspace_settings;
		if (settings) {
			const rows = JSON.parse(await readFile(path.join(input.archiveDir, settings.file), "utf8"));
			for (const row of rows) if ((await input.sql.query(`select id from "workspace_settings" where id = $1`, [row.id]))[0]) {
				const assignments = Object.keys(row).filter((key) => key !== "id").map((key, index) => `${ident(key)} = $${index + 2}`);
				if (assignments.length) await input.sql.query(`update "workspace_settings" set ${assignments.join(", ")} where id = $1`, [row.id, ...Object.keys(row).filter((key) => key !== "id").map((key) => row[key])]);
			} else await insertRow(input.sql, "workspace_settings", row);
		}
		await input.sql.query("commit");
	} catch (error) {
		try {
			await input.sql.query("rollback");
		} catch {}
		throw error;
	}
	if (input.storageRoot) for (const blob of manifest.blobs) {
		const bytes = await readFile(path.join(input.archiveDir, "blobs", blob.key));
		const target = resolveStoragePath(input.storageRoot, blob.key);
		await mkdir(path.dirname(target), { recursive: true });
		await writeFile(target, bytes);
	}
	return manifest;
}
async function insertRow(sql, table, row) {
	const keys = Object.keys(row).filter((key) => row[key] !== void 0);
	if (!keys.length) return;
	const columns = keys.map(ident).join(", ");
	const values = keys.map((_, index) => `$${index + 1}`).join(", ");
	await sql.query(`insert into ${ident(table)} (${columns}) values (${values})`, keys.map((key) => row[key]));
}
async function removeArchive(archiveDir) {
	await rm(archiveDir, {
		recursive: true,
		force: true
	});
}
async function archiveBytes(archiveDir) {
	return directoryBytes(archiveDir);
}
async function directoryBytes(dir) {
	let total = 0;
	let names = [];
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
function backupsRoot() {
	return path.join(dataRoot(), "backups");
}
async function storeBackup(sql, userId, note, kind = "manual") {
	const id = uid("bak");
	const archiveDir = path.join(backupsRoot(), id);
	const deployment = readDeployment();
	const manifest = await createArchive({
		sql,
		storageRoot: deployment.driver === "filesystem" ? dataRoot() : void 0,
		archiveDir
	});
	if (process.env.DATABASE_URL && deployment.mode !== "preview") await dumpPostgres(path.join(archiveDir, "database.dump")).catch(() => void 0);
	const bytes = await archiveBytes(archiveDir);
	await sql`
    insert into backup_records (id, created_by, note, size_bytes, payload, location, archive_path, checksum, status, kind)
    values (
      ${id}, ${userId}, ${note.trim().slice(0, 200) || (kind === "daily" ? "Daily automatic backup" : "Manual snapshot")}, ${bytes}, ${JSON.stringify({ version: 2 })},
      ${"filesystem"}, ${archiveDir}, ${manifest.checksum}, ${"complete"}, ${kind}
    )
  `;
	const retentionRows = await sql`select backup_retention from workspace_settings where id = 1`;
	const old = await sql`
    select id, archive_path from backup_records
    where kind <> 'safety'
    order by created_at desc
    offset ${Math.max(1, Number(retentionRows[0]?.backup_retention ?? 14) || 14)}
  `;
	for (const row of old) {
		if (str(row, "archive_path")) await removeArchive(str(row, "archive_path"));
		await sql`delete from backup_records where id = ${str(row, "id")}`;
	}
	return {
		id,
		bytes,
		checksum: manifest.checksum,
		directory: archiveDir
	};
}
async function restoreStoredBackup(sql, archivePath) {
	await restoreArchive({
		sql,
		storageRoot: readDeployment().driver === "filesystem" ? dataRoot() : void 0,
		archiveDir: archivePath
	});
}
function dumpPostgres(file) {
	const databaseUrl = process.env.DATABASE_URL;
	if (!databaseUrl) return Promise.resolve();
	return new Promise((resolve, reject) => {
		const child = spawn("pg_dump", [
			"--format=custom",
			"--file",
			file,
			databaseUrl
		], { stdio: "ignore" });
		child.on("error", reject);
		child.on("exit", (code) => code === 0 ? resolve() : reject(/* @__PURE__ */ new Error("pg_dump failed")));
	});
}
var scheduleStarted = false;
function startBackupSchedule() {
	if (scheduleStarted) return;
	if (readDeployment().mode !== "lan") return;
	scheduleStarted = true;
	const tick = async () => {
		try {
			const sql = await getSql();
			const rows = await sql`select max(created_at) as latest from backup_records where kind = 'daily'`;
			const latest = rows[0]?.latest ? new Date(String(rows[0].latest)).getTime() : 0;
			if (latest && Date.now() - latest < 72e6) return;
			const admin = await sql`select user_id from members where role = 'super_admin' and status = 'active' order by user_id limit 1`;
			if (!admin[0]) return;
			await storeBackup(sql, str(admin[0], "user_id"), "Daily automatic backup", "daily");
		} catch (error) {
			console.error("[backup] daily backup failed", error);
		}
	};
	setInterval(() => void tick(), 36e5).unref?.();
	tick();
}
//#endregion
export { restoreStoredBackup, startBackupSchedule, storeBackup };
