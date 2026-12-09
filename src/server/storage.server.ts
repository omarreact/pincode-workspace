import { randomBytes } from "node:crypto";
import { mkdir, rename, rm, stat } from "node:fs/promises";
import path from "node:path";
import { readDeployment } from "@/lib/deploy-policy";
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

export type StoredObject = {
  driver: "filesystem" | "database";
  key: string;
  sha256: string;
  size: number;
  content: string;
};

type UploadSession = {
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
  chunks?: Buffer[];
};

const sessions = new Map<string, UploadSession>();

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
  if (input.driver === "filesystem" && input.key) await removeStorageKey(dataRoot(), input.key);
}

export function beginUpload(input: {
  userId: string;
  name: string;
  mime: string;
  size: number;
  folderId?: string;
  projectId?: string;
  taskId?: string;
  replaceId?: string;
  category?: StorageCategory;
}): UploadSession {
  const deployment = readDeployment();
  if (input.size > deployment.uploadBytes) {
    throw new Error(`File is larger than the ${Math.round(deployment.uploadBytes / (1024 * 1024))} MB upload limit.`);
  }
  const id = `upl${randomBytes(12).toString("hex")}`;
  const session: UploadSession = {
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
    tempKey: storageKey("temporary", id),
  };
  sessions.set(id, session);
  return session;
}

export function getUpload(id: string, userId: string): UploadSession {
  const session = sessions.get(id);
  if (!session || session.userId !== userId) throw new Error("Upload was not found.");
  return session;
}

export async function writeUploadChunk(id: string, userId: string, offset: number, bytes: Buffer): Promise<{ received: number }> {
  const session = getUpload(id, userId);
  if (offset !== session.received) throw new Error("Upload chunks must arrive in order. Start the upload again.");
  if (session.received + bytes.length > session.size) throw new Error("Upload is larger than declared.");
  if (readDeployment().driver === "database") {
    session.chunks ??= [];
    session.chunks.push(Buffer.from(bytes));
    session.received += bytes.length;
    return { received: session.received };
  }
  const root = await rootReady();
  await writeChunkAt(resolveStoragePath(root, session.tempKey), offset, bytes);
  session.received += bytes.length;
  return { received: session.received };
}

export async function finishUpload(id: string, userId: string): Promise<{ session: UploadSession; stored: StoredObject }> {
  const session = getUpload(id, userId);
  if (session.received !== session.size) throw new Error("Upload is incomplete.");
  if (readDeployment().driver === "database") {
    const bytes = Buffer.concat(session.chunks ?? []);
    sessions.delete(id);
    if (bytes.length !== session.size) throw new Error("Stored size does not match the upload.");
    return { session, stored: await saveBytes(session.category, `fil${randomBytes(9).toString("hex")}`, bytes) };
  }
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
  sessions.delete(id);
  return {
    session,
    stored: { driver: "filesystem", key, sha256, size: actual, content: "" },
  };
}

export async function cancelUpload(id: string, userId: string): Promise<void> {
  const session = getUpload(id, userId);
  sessions.delete(id);
  if (readDeployment().driver === "filesystem") {
    await rm(resolveStoragePath(dataRoot(), session.tempKey), { force: true });
  }
}

export async function openDownload(input: { driver: string; key: string; content: string }) {
  if (input.driver === "filesystem" && input.key) {
    const filePath = resolveStoragePath(dataRoot(), input.key);
    const size = (await stat(filePath)).size;
    return { kind: "path" as const, filePath, size };
  }
  const bytes = input.content ? Buffer.from(input.content, "base64") : Buffer.alloc(0);
  return { kind: "buffer" as const, bytes, size: bytes.length };
}
