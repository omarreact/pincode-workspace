import { createHash } from "node:crypto";
import { constants, createReadStream } from "node:fs";
import { mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
import path from "node:path";

export const STORAGE_CATEGORIES = [
  "files",
  "projects",
  "attachments",
  "chat-files",
  "documentation",
  "avatars",
  "temporary",
  "backups",
  "trash",
] as const;

export type StorageCategory = (typeof STORAGE_CATEGORIES)[number];

const KEY_RE = /^[a-z0-9-]{1,40}\/[A-Za-z0-9_-]{6,80}$/;

export function storageKey(category: string, id: string): string {
  if (!(STORAGE_CATEGORIES as readonly string[]).includes(category)) {
    throw new Error("Unknown storage category.");
  }
  if (!/^[A-Za-z0-9_-]{6,80}$/.test(id)) throw new Error("Invalid storage id.");
  return `${category}/${id}`;
}

export function resolveStoragePath(root: string, key: string): string {
  if (!KEY_RE.test(key) || key.includes("..") || key.includes("\\")) {
    throw new Error("Invalid storage key.");
  }
  const rootResolved = path.resolve(root);
  const full = path.resolve(rootResolved, key);
  const prefix = rootResolved.endsWith(path.sep) ? rootResolved : rootResolved + path.sep;
  if (full !== rootResolved && !full.startsWith(prefix)) throw new Error("Path traversal blocked.");
  return full;
}

export async function ensureStorageLayout(root: string): Promise<void> {
  for (const category of STORAGE_CATEGORIES) {
    await mkdir(path.join(root, category), { recursive: true });
  }
}

export function sha256Buffer(bytes: Buffer): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export async function sha256File(filePath: string): Promise<string> {
  const hash = createHash("sha256");
  await new Promise<void>((resolve, reject) => {
    const stream = createReadStream(filePath);
    stream.on("data", (chunk) => hash.update(chunk));
    stream.on("error", reject);
    stream.on("end", () => resolve());
  });
  return hash.digest("hex");
}

export async function writeBytesAtomic(filePath: string, bytes: Buffer): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const temporary = `${filePath}.partial-${process.pid}`;
  await writeFile(temporary, bytes);
  await rename(temporary, filePath);
}

export async function writeChunkAt(filePath: string, offset: number, bytes: Buffer): Promise<void> {
  await mkdir(path.dirname(filePath), { recursive: true });
  const handle = await open(filePath, constants.O_RDWR | constants.O_CREAT);
  try {
    await handle.write(bytes, 0, bytes.length, offset);
  } finally {
    await handle.close();
  }
}

export async function readByteRange(filePath: string, start: number, end: number): Promise<Buffer> {
  const handle = await open(filePath, "r");
  try {
    const length = Math.max(0, end - start);
    const buffer = Buffer.alloc(length);
    await handle.read(buffer, 0, length, start);
    return buffer;
  } finally {
    await handle.close();
  }
}

export async function fileSize(filePath: string): Promise<number> {
  const info = await stat(filePath);
  return info.size;
}

export async function removeStorageKey(root: string, key: string): Promise<void> {
  if (!key) return;
  const full = resolveStoragePath(root, key);
  await rm(full, { force: true });
}

export async function readStorageBytes(root: string, key: string): Promise<Buffer> {
  return readFile(resolveStoragePath(root, key));
}
