import { h as previewKind, o as assertAllowedFile } from "./pure-CVtbND6U.mjs";
import { n as beginUpload, o as finishUpload, p as writeUploadChunk, r as cancelUpload, s as openDownload } from "./storage.server-Bz1UEQiH.mjs";
import { commitStoredFile, loadDownloadable, prepareUpload } from "./comms.server-BGPx_oMQ.mjs";
import { requireUserId } from "./verify.server-QnOqbS65.mjs";
import { Readable } from "node:stream";
import { createReadStream } from "node:fs";
//#region node_modules/.nitro/vite/services/ssr/assets/files-http.server-C-N7DLgX.js
async function userFromRequest(request) {
	const header = request.headers.get("authorization");
	const bearer = header?.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : void 0;
	const queryToken = new URL(request.url).searchParams.get("access_token") ?? void 0;
	return requireUserId(bearer || queryToken);
}
async function handleUploadInit(request) {
	const userId = await userFromRequest(request);
	const body = await request.json();
	const name = assertAllowedFile(body.name ?? "");
	const size = Number(body.size);
	if (!Number.isFinite(size) || size <= 0) return Response.json({ error: "Choose a file." }, { status: 400 });
	await prepareUpload(userId, {
		name,
		size,
		projectId: body.projectId,
		taskId: body.taskId,
		folderId: body.folderId
	});
	const session = beginUpload({
		userId,
		name,
		mime: (body.mime || "application/octet-stream").slice(0, 120),
		size,
		folderId: body.folderId,
		projectId: body.projectId,
		taskId: body.taskId,
		replaceId: body.replaceId,
		category: body.category === "chat-files" || body.category === "attachments" ? body.category : "files"
	});
	return Response.json({
		uploadId: session.id,
		size: session.size
	});
}
async function handleUploadChunk(request) {
	const userId = await userFromRequest(request);
	const url = new URL(request.url);
	const uploadId = url.searchParams.get("uploadId") ?? "";
	const offset = Number(url.searchParams.get("offset") ?? "0");
	const bytes = Buffer.from(await request.arrayBuffer());
	if (!bytes.length) return Response.json({ error: "Empty chunk." }, { status: 400 });
	const progress = await writeUploadChunk(uploadId, userId, offset, bytes);
	return Response.json(progress);
}
async function handleUploadComplete(request) {
	const userId = await userFromRequest(request);
	const body = await request.json();
	const finished = await finishUpload(body.uploadId ?? "", userId);
	const saved = await commitStoredFile(userId, {
		name: finished.session.name,
		mime: finished.session.mime,
		folderId: finished.session.folderId,
		projectId: finished.session.projectId,
		taskId: finished.session.taskId,
		replaceId: finished.session.replaceId,
		stored: finished.stored
	});
	return Response.json(saved);
}
async function handleUploadCancel(request) {
	const userId = await userFromRequest(request);
	const body = await request.json();
	await cancelUpload(body.uploadId ?? "", userId);
	return Response.json({ ok: true });
}
async function handleDownload(request) {
	const userId = await userFromRequest(request);
	const id = new URL(request.url).searchParams.get("id") ?? "";
	const file = await loadDownloadable(userId, id);
	const opened = await openDownload(file);
	const headers = new Headers({
		"content-type": file.mime || "application/octet-stream",
		"content-length": String(opened.size),
		"content-disposition": `${previewKind(file.name, file.mime) === "none" ? "attachment" : "inline"}; filename="${encodeURIComponent(file.name)}"`,
		"cache-control": "private, no-store"
	});
	if (opened.kind === "buffer") return new Response(opened.bytes, { headers });
	const stream = createReadStream(opened.filePath);
	return new Response(Readable.toWeb(stream), { headers });
}
//#endregion
export { handleDownload, handleUploadCancel, handleUploadChunk, handleUploadComplete, handleUploadInit, userFromRequest };
