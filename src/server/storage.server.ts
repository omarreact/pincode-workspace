import { randomBytes } from "node:crypto";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { readDeployment } from "@/lib/deploy-policy";
import { getSql } from "@/lib/db";
import {
  ensureStorageLayout,
  fileSize,
  readStorageBytes,
  removeStorageKey,
  resolveStoragePath,
  sha256Buffer,
  sha256File,
  storageKey,
  writeBytesAtomic,
  writeChunkAt,
  type StorageCategory,
} from "./storage-path.ts";
import { cpanelDelete, cpanelGet, cpanelObjectId, cpanelPut, cpanelStorageConfigured } from "./cpanel-storage.server.ts";

export type StoredObject = {
  driver: "filesystem" | "database" | "cpanel";
  key: string;
  sha256: string;
  size: number;
  content: string;
};

export type UploadSession = {
  id: string;
  userId: string;
  name: string;
  mime: string;
  size: number;
  received: number;
  folderId?: string;
  projectId?: string;
  taskId?: string;
  replaceId?: string;
  category: StorageCategory;
  tempKey: string;
};

type Row = Record<string, unknown>;

/** Per-driver chunk plan the browser follows. Vercel caps a request body at 4.5 MB, so hosted chunks stay small. */
export function uploadPlan(): { chunkSize: number; parallel: number } {
  return readDeployment().driver === "database"
    ? { chunkSize: 2 * 1024 * 1024, parallel: 4 }
    : { chunkSize: 4 * 1024 * 1024, parallel: 4 };
}

function optional(value: unknown): string | undefined {
  return typeof value === "string" && value ? value : undefined;
}

function fromRow(row: Row, received: number): UploadSession {
  return {
    id: String(row.id),
    userId: String(row.user_id),
    name: String(row.name),
    mime: String(row.mime),
    size: Number(row.size_bytes),
    received,
    folderId: optional(row.folder_id),
    projectId: optional(row.project_id),
    taskId: optional(row.task_id),
    replaceId: optional(row.replace_id),
    category: String(row.category) as StorageCategory,
    tempKey: String(row.temp_key),
  };
}

export function deploymentStorage() {
  return readDeployment();
}

export function dataRoot(): string {
  const configured = process.env.DATA_DIR?.trim();
  if (configured) return path.resolve(configured);
  if (readDeployment().mode === "lan") {
    throw new Error("LAN deployment requires DATA_DIR, for example D:\\PINCODE-IT-DATA.");
  }
  return path.resolve(process.cwd(), ".data");
}

async function rootReady(): Promise<string> {
  const root = dataRoot();
  await ensureStorageLayout(root);
  return root;
}

export async function saveBytes(category: StorageCategory, id: string, bytes: Buffer): Promise<StoredObject> {
  const deployment = readDeployment();
  const sha256 = sha256Buffer(bytes);
  if (deployment.driver === "database" && cpanelStorageConfigured()) {
    const key = cpanelObjectId(id);
    try {
      await cpanelPut(key, bytes);
      return { driver: "cpanel", key, sha256, size: bytes.length, content: "" };
    } catch (error) {
      // Never lose an upload because the cPanel server is unreachable: keep it in the database instead.
      console.warn("[storage] cPanel storage unavailable, saving in the database:", error instanceof Error ? error.message : error);
    }
  }
  if (deployment.driver === "database") {
    return {
      driver: "database",
      key: "",
      sha256,
      size: bytes.length,
      content: bytes.toString("base64"),
    };
  }
  const root = await rootReady();
  const key = storageKey(category, id);
  await writeBytesAtomic(resolveStoragePath(root, key), bytes);
  return { driver: "filesystem", key, sha256, size: bytes.length, content: "" };
}

export async function readObject(input: { driver: string; key: string; content: string }): Promise<Buffer> {
  if (input.driver === "cpanel" && input.key) return cpanelGet(input.key);
  if (input.driver === "filesystem" && input.key) {
    return readStorageBytes(dataRoot(), input.key);
  }
  if (!input.content) return Buffer.alloc(0);
  return Buffer.from(input.content, "base64");
}

export async function copyObject(input: { driver: string; key: string; content: string }, category: StorageCategory, id: string): Promise<StoredObject> {
  const bytes = await readObject(input);
  return saveBytes(category, id, bytes);
}

export async function removeObject(input: { driver: string; key: string }): Promise<void> {
  if (input.driver === "cpanel" && input.key) {
    // Errors propagate on purpose: the caller then keeps the database row (and its key) so the delete can be retried.
    await cpanelDelete(input.key);
    return;
  }
  if (input.driver === "filesystem" && input.key) await removeStorageKey(dataRoot(), input.key);
}

/**
 * Removes a freshly stored cPanel object after a rejected commit, but only when no file or version row points at it
 * (a later bookkeeping write can fail after the file row was saved).
 */
export async function discardUnreferencedObject(stored: { driver: string; key: string }): Promise<void> {
  if (stored.driver !== "cpanel" || !stored.key) return;
  try {
    const sql = await getSql();
    const used = await sql<Row>`
      select 1 as hit from files where storage_key = ${stored.key}
      union all select 1 as hit from file_versions where storage_key = ${stored.key} limit 1
    `;
    if (used.length > 0) return;
    await removeObject(stored);
  } catch (error) {
    console.warn("[storage] could not discard unreferenced cPanel object:", error instanceof Error ? error.message : error);
  }
}

const STALE_UPLOAD_MS = 24 * 60 * 60 * 1000;

async function sweepStaleUploads(): Promise<void> {
  const sql = await getSql();
  const stale = await sql<Row>`select id, temp_key from upload_sessions where created_at < ${new Date(Date.now() - STALE_UPLOAD_MS).toISOString()} limit 50`;
  for (const row of stale) {
    if (readDeployment().driver === "filesystem" && row.temp_key) {
      await rm(resolveStoragePath(dataRoot(), String(row.temp_key)), { force: true }).catch(() => undefined);
    }
    await sql`delete from upload_sessions where id = ${String(row.id)}`;
  }
}

export async function beginUpload(input: {
  userId: string;
  name: string;
  mime: string;
  size: number;
  folderId?: string;
  projectId?: string;
  taskId?: string;
  replaceId?: string;
  category?: StorageCategory;
}): Promise<UploadSession> {
  const deployment = readDeployment();
  if (input.size > deployment.uploadBytes) {
    throw new Error(`File is larger than the ${Math.round(deployment.uploadBytes / (1024 * 1024))} MB upload limit.`);
  }
  const sql = await getSql();
  void sweepStaleUploads().catch(() => undefined);
  const id = `upl${randomBytes(12).toString("hex")}`;
  const tempKey = storageKey("temporary", id);
  await sql`
    insert into upload_sessions (id, user_id, name, mime, size_bytes, folder_id, project_id, task_id, replace_id, category, temp_key)
    values (${id}, ${input.userId}, ${input.name}, ${input.mime}, ${input.size}, ${input.folderId ?? null}, ${input.projectId ?? null},
      ${input.taskId ?? null}, ${input.replaceId ?? null}, ${input.category ?? "files"}, ${tempKey})
  `;
  return {
    id,
    userId: input.userId,
    name: input.name,
    mime: input.mime,
    size: input.size,
    received: 0,
    folderId: input.folderId,
    projectId: input.projectId,
    taskId: input.taskId,
    replaceId: input.replaceId,
    category: input.category ?? "files",
    tempKey,
  };
}

export async function getUpload(id: string, userId: string): Promise<UploadSession> {
  const sql = await getSql();
  const rows = await sql<Row>`select * from upload_sessions where id = ${id} and user_id = ${userId} limit 1`;
  if (!rows[0]) throw new Error("Upload was not found. Start the upload again.");
  const sum = await sql<Row>`select coalesce(sum(length_bytes), 0)::bigint as total from upload_chunks where upload_id = ${id}`;
  return fromRow(rows[0], Number(sum[0]?.total ?? 0));
}

/**
 * Stores one chunk. Chunks may arrive in any order and a repeated chunk simply replaces itself,
 * so the browser can send several at once and retry safely.
 */
export async function writeUploadChunk(id: string, userId: string, offset: number, bytes: Buffer): Promise<{ received: number }> {
  if (!Number.isInteger(offset) || offset < 0) throw new Error("Invalid upload offset.");
  const session = await getUpload(id, userId);
  if (offset + bytes.length > session.size) throw new Error("Upload is larger than declared.");
  const sql = await getSql();
  if (readDeployment().driver === "database") {
    await sql`
      insert into upload_chunks (upload_id, offset_bytes, length_bytes, data) values (${id}, ${offset}, ${bytes.length}, ${bytes})
      on conflict (upload_id, offset_bytes) do update set length_bytes = excluded.length_bytes, data = excluded.data
    `;
  } else {
    const root = await rootReady();
    await writeChunkAt(resolveStoragePath(root, session.tempKey), offset, bytes);
    await sql`
      insert into upload_chunks (upload_id, offset_bytes, length_bytes, data) values (${id}, ${offset}, ${bytes.length}, ${null})
      on conflict (upload_id, offset_bytes) do update set length_bytes = excluded.length_bytes
    `;
  }
  const sum = await sql<Row>`select coalesce(sum(length_bytes), 0)::bigint as total from upload_chunks where upload_id = ${id}`;
  return { received: Number(sum[0]?.total ?? 0) };
}

/** Chunks must cover the file exactly once, with no gaps or overlaps. */
function assertContiguous(rows: Row[], size: number): void {
  let expected = 0;
  for (const row of rows) {
    if (Number(row.offset_bytes) !== expected) throw new Error("Upload is incomplete. Some parts did not arrive.");
    expected += Number(row.length_bytes);
  }
  if (expected !== size) throw new Error("Upload is incomplete.");
}

export async function finishUpload(id: string, userId: string): Promise<{ session: UploadSession; stored: StoredObject }> {
  const session = await getUpload(id, userId);
  const sql = await getSql();
  if (session.received !== session.size) throw new Error("Upload is incomplete.");
  if (readDeployment().driver === "database") {
    const rows = await sql<Row>`select offset_bytes, length_bytes, data from upload_chunks where upload_id = ${id} order by offset_bytes`;
    assertContiguous(rows, session.size);
    const bytes = Buffer.concat(rows.map((row) => Buffer.from(row.data as Uint8Array)));
    if (bytes.length !== session.size) throw new Error("Stored size does not match the upload.");
    const stored = await saveBytes(session.category, `fil${randomBytes(9).toString("hex")}`, bytes);
    await sql`delete from upload_sessions where id = ${id}`;
    return { session, stored };
  }
  const rows = await sql<Row>`select offset_bytes, length_bytes from upload_chunks where upload_id = ${id} order by offset_bytes`;
  assertContiguous(rows, session.size);
  const root = await rootReady();
  const tempPath = resolveStoragePath(root, session.tempKey);
  const actual = await fileSize(tempPath);
  if (actual !== session.size) throw new Error("Stored size does not match the upload.");
  const sha256 = await sha256File(tempPath);
  const fileId = session.replaceId && /^[A-Za-z0-9_-]{6,80}$/.test(session.replaceId) ? `${session.replaceId}v${Date.now().toString(36)}` : `fil${randomBytes(9).toString("hex")}`;
  const key = storageKey(session.category, fileId.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 80));
  const target = resolveStoragePath(root, key);
  await mkdir(path.dirname(target), { recursive: true });
  await rename(tempPath, target);
  await sql`delete from upload_sessions where id = ${id}`;
  return {
    session,
    stored: { driver: "filesystem", key, sha256, size: actual, content: "" },
  };
}

export async function cancelUpload(id: string, userId: string): Promise<void> {
  const session = await getUpload(id, userId).catch(() => null);
  if (!session) return;
  const sql = await getSql();
  await sql`delete from upload_sessions where id = ${id}`;
  if (readDeployment().driver === "filesystem") {
    await rm(resolveStoragePath(dataRoot(), session.tempKey), { force: true });
  }
}

export async function openDownload(input: { driver: string; key: string; content: string }) {
  if (input.driver === "cpanel" && input.key) {
    const bytes = await cpanelGet(input.key);
    return { kind: "buffer" as const, bytes, size: bytes.length };
  }
  if (input.driver === "filesystem" && input.key) {
    const filePath = resolveStoragePath(dataRoot(), input.key);
    const size = (await stat(filePath)).size;
    return { kind: "path" as const, filePath, size };
  }
  const bytes = input.content ? Buffer.from(input.content, "base64") : Buffer.alloc(0);
  return { kind: "buffer" as const, bytes, size: bytes.length };
}
