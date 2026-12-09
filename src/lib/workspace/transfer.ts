import { getBearerToken } from "@/lib/auth/client";

function authHeaders(json = false): Headers {
  const headers = new Headers();
  if (json) headers.set("content-type", "application/json");
  const token = getBearerToken();
  if (token) headers.set("authorization", `Bearer ${token}`);
  return headers;
}

export function fileDownloadUrl(id: string): string {
  const token = getBearerToken();
  const base = `/api/files/content?id=${encodeURIComponent(id)}`;
  return token ? `${base}&access_token=${encodeURIComponent(token)}` : base;
}

export async function uploadInChunks(
  file: File,
  meta: { folderId?: string; projectId?: string; taskId?: string; replaceId?: string; category?: "files" | "chat-files" | "attachments" },
  onProgress?: (ratio: number) => void,
): Promise<{ id: string }> {
  const controller = new AbortController();
  const init = await fetch("/api/files/upload", {
    method: "POST",
    headers: authHeaders(true),
    signal: controller.signal,
    body: JSON.stringify({
      name: file.name,
      mime: file.type || "application/octet-stream",
      size: file.size,
      ...meta,
    }),
  });
  const started = (await init.json()) as { uploadId?: string; error?: string };
  if (!init.ok || !started.uploadId) throw new Error(started.error || "Upload could not start.");
  const chunkSize = 1024 * 1024;
  let offset = 0;
  try {
    while (offset < file.size) {
      const slice = file.slice(offset, Math.min(file.size, offset + chunkSize));
      const response = await fetch(`/api/files/chunk?uploadId=${encodeURIComponent(started.uploadId)}&offset=${offset}`, {
        method: "PUT",
        headers: authHeaders(),
        body: slice,
        signal: controller.signal,
      });
      if (!response.ok) {
        const failed = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(failed.error || "Upload interrupted.");
      }
      offset += slice.size;
      onProgress?.(file.size ? offset / file.size : 1);
    }
    const done = await fetch("/api/files/complete", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ uploadId: started.uploadId }),
    });
    const saved = (await done.json()) as { id?: string; error?: string };
    if (!done.ok || !saved.id) throw new Error(saved.error || "Upload could not be saved.");
    onProgress?.(1);
    return { id: saved.id };
  } catch (error) {
    await fetch("/api/files/cancel", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ uploadId: started.uploadId }),
    }).catch(() => undefined);
    throw error;
  }
}
