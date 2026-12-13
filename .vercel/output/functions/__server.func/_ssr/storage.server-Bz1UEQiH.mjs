import { c as readDeployment } from "./db-DvjccJjn.mjs";
import { createHash, randomBytes } from "node:crypto";
import { createReadStream } from "node:fs";
import path from "node:path";
import { mkdir, open, readFile, rename, rm, stat, writeFile } from "node:fs/promises";
//#region node_modules/.nitro/vite/services/ssr/assets/storage.server-Bz1UEQiH.js
var STORAGE_CATEGORIES = [
	"files",
	"projects",
	"attachments",
	"chat-files",
	"documentation",
	"avatars",
	"temporary",
	"backups",
	"trash"
];
var KEY_RE = /^[a-z0-9-]{1,40}\/[A-Za-z0-9_-]{6,80}$/;
function storageKey(category, id) {
	if (!STORAGE_CATEGORIES.includes(category)) throw new Error("Unknown storage category.");
	if (!/^[A-Za-z0-9_-]{6,80}$/.test(id)) throw new Error("Invalid storage id.");
	return `${category}/${id}`;
}
function resolveStoragePath(root, key) {
	if (!KEY_RE.test(key) || key.includes("..") || key.includes("\\")) throw new Error("Invalid storage key.");
	const rootResolved = path.resolve(root);
	const full = path.resolve(rootResolved, key);
	const prefix = rootResolved.endsWith(path.sep) ? rootResolved : rootResolved + path.sep;
	if (full !== rootResolved && !full.startsWith(prefix)) throw new Error("Path traversal blocked.");
	return full;
}
async function ensureStorageLayout(root) {
	for (const category of STORAGE_CATEGORIES) await mkdir(path.join(root, category), { recursive: true });
}
function sha256Buffer(bytes) {
	return createHash("sha256").update(bytes).digest("hex");
}
async function sha256File(filePath) {
	const hash = createHash("sha256");
	await new Promise((resolve, reject) => {
		const stream = createReadStream(filePath);
		stream.on("data", (chunk) => hash.update(chunk));
		stream.on("error", reject);
		stream.on("end", () => resolve());
	});
	return hash.digest("hex");
}
async function writeBytesAtomic(filePath, bytes) {
	await mkdir(path.dirname(filePath), { recursive: true });
	const temporary = `${filePath}.partial-${process.pid}`;
	await writeFile(temporary, bytes);
	await rename(temporary, filePath);
}
async function writeChunkAt(filePath, offset, bytes) {
	await mkdir(path.dirname(filePath), { recursive: true });
	const handle = await open(filePath, "a+");
	try {
		await handle.write(bytes, 0, bytes.length, offset);
	} finally {
		await handle.close();
	}
}
async function fileSize(filePath) {
	return (await stat(filePath)).size;
}
async function removeStorageKey(root, key) {
	if (!key) return;
	const full = resolveStoragePath(root, key);
	await rm(full, { force: true });
}
async function readStorageBytes(root, key) {
	return readFile(resolveStoragePath(root, key));
}
var sessions = /* @__PURE__ */ new Map();
function dataRoot() {
	const configured = process.env.DATA_DIR?.trim();
	if (configured) return path.resolve(configured);
	if (readDeployment().mode === "lan") throw new Error("LAN deployment requires DATA_DIR, for example D:\\PINCODE-IT-DATA.");
	return path.resolve(process.cwd(), ".data");
}
async function rootReady() {
	const root = dataRoot();
	await ensureStorageLayout(root);
	return root;
}
async function saveBytes(category, id, bytes) {
	const deployment = readDeployment();
	const sha256 = sha256Buffer(bytes);
	if (deployment.driver === "database") return {
		driver: "database",
		key: "",
		sha256,
		size: bytes.length,
		content: bytes.toString("base64")
	};
	const root = await rootReady();
	const key = storageKey(category, id);
	await writeBytesAtomic(resolveStoragePath(root, key), bytes);
	return {
		driver: "filesystem",
		key,
		sha256,
		size: bytes.length,
		content: ""
	};
}
async function readObject(input) {
	if (input.driver === "filesystem" && input.key) return readStorageBytes(dataRoot(), input.key);
	if (!input.content) return Buffer.alloc(0);
	return Buffer.from(input.content, "base64");
}
async function copyObject(input, category, id) {
	return saveBytes(category, id, await readObject(input));
}
async function removeObject(input) {
	if (input.driver === "filesystem" && input.key) await removeStorageKey(dataRoot(), input.key);
}
function beginUpload(input) {
	const deployment = readDeployment();
	if (input.size > deployment.uploadBytes) throw new Error(`File is larger than the ${Math.round(deployment.uploadBytes / 1048576)} MB upload limit.`);
	const id = `upl${randomBytes(12).toString("hex")}`;
	const session = {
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
		tempKey: storageKey("temporary", id)
	};
	sessions.set(id, session);
	return session;
}
function getUpload(id, userId) {
	const session = sessions.get(id);
	if (!session || session.userId !== userId) throw new Error("Upload was not found.");
	return session;
}
async function writeUploadChunk(id, userId, offset, bytes) {
	const session = getUpload(id, userId);
	if (offset !== session.received) throw new Error("Upload chunks must arrive in order. Start the upload again.");
	if (session.received + bytes.length > session.size) throw new Error("Upload is larger than declared.");
	if (readDeployment().driver === "database") {
		session.chunks ??= [];
		session.chunks.push(Buffer.from(bytes));
		session.received += bytes.length;
		return { received: session.received };
	}
	await writeChunkAt(resolveStoragePath(await rootReady(), session.tempKey), offset, bytes);
	session.received += bytes.length;
	return { received: session.received };
}
async function finishUpload(id, userId) {
	const session = getUpload(id, userId);
	if (session.received !== session.size) throw new Error("Upload is incomplete.");
	if (readDeployment().driver === "database") {
		const bytes = Buffer.concat(session.chunks ?? []);
		sessions.delete(id);
		if (bytes.length !== session.size) throw new Error("Stored size does not match the upload.");
		return {
			session,
			stored: await saveBytes(session.category, `fil${randomBytes(9).toString("hex")}`, bytes)
		};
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
		stored: {
			driver: "filesystem",
			key,
			sha256,
			size: actual,
			content: ""
		}
	};
}
async function cancelUpload(id, userId) {
	const session = getUpload(id, userId);
	sessions.delete(id);
	if (readDeployment().driver === "filesystem") await rm(resolveStoragePath(dataRoot(), session.tempKey), { force: true });
}
async function openDownload(input) {
	if (input.driver === "filesystem" && input.key) {
		const filePath = resolveStoragePath(dataRoot(), input.key);
		return {
			kind: "path",
			filePath,
			size: (await stat(filePath)).size
		};
	}
	const bytes = input.content ? Buffer.from(input.content, "base64") : Buffer.alloc(0);
	return {
		kind: "buffer",
		bytes,
		size: bytes.length
	};
}
//#endregion
export { dataRoot as a, readObject as c, saveBytes as d, storageKey as f, copyObject as i, removeObject as l, beginUpload as n, finishUpload as o, writeUploadChunk as p, cancelUpload as r, openDownload as s, STORAGE_CATEGORIES as t, resolveStoragePath as u };
