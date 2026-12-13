import { r as getBearerToken } from "./client-fHLF5Gb3.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/transfer-DSvUPtwH.js
function authHeaders(json = false) {
	const headers = new Headers();
	if (json) headers.set("content-type", "application/json");
	const token = getBearerToken();
	if (token) headers.set("authorization", `Bearer ${token}`);
	return headers;
}
function fileDownloadUrl(id) {
	const token = getBearerToken();
	const base = `/api/files/content?id=${encodeURIComponent(id)}`;
	return token ? `${base}&access_token=${encodeURIComponent(token)}` : base;
}
async function uploadInChunks(file, meta, onProgress) {
	const controller = new AbortController();
	const init = await fetch("/api/files/upload", {
		method: "POST",
		headers: authHeaders(true),
		signal: controller.signal,
		body: JSON.stringify({
			name: file.name,
			mime: file.type || "application/octet-stream",
			size: file.size,
			...meta
		})
	});
	const started = await init.json();
	if (!init.ok || !started.uploadId) throw new Error(started.error || "Upload could not start.");
	const chunkSize = 1048576;
	let offset = 0;
	try {
		while (offset < file.size) {
			const slice = file.slice(offset, Math.min(file.size, offset + chunkSize));
			const response = await fetch(`/api/files/chunk?uploadId=${encodeURIComponent(started.uploadId)}&offset=${offset}`, {
				method: "PUT",
				headers: authHeaders(),
				body: slice,
				signal: controller.signal
			});
			if (!response.ok) {
				const failed = await response.json().catch(() => ({}));
				throw new Error(failed.error || "Upload interrupted.");
			}
			offset += slice.size;
			onProgress?.(file.size ? offset / file.size : 1);
		}
		const done = await fetch("/api/files/complete", {
			method: "POST",
			headers: authHeaders(true),
			body: JSON.stringify({ uploadId: started.uploadId })
		});
		const saved = await done.json();
		if (!done.ok || !saved.id) throw new Error(saved.error || "Upload could not be saved.");
		onProgress?.(1);
		return { id: saved.id };
	} catch (error) {
		await fetch("/api/files/cancel", {
			method: "POST",
			headers: authHeaders(true),
			body: JSON.stringify({ uploadId: started.uploadId })
		}).catch(() => void 0);
		throw error;
	}
}
//#endregion
export { uploadInChunks as n, fileDownloadUrl as t };
