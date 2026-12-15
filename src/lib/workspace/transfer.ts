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

export type UploadStats = { sent: number; total: number; bytesPerSecond: number };
type UploadMeta = { folderId?: string; projectId?: string; taskId?: string; replaceId?: string; category?: "files" | "chat-files" | "attachments" };
type UploadOptions = { signal?: AbortSignal };

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Waits until the browser is back online (or a short while passes) so retries do not burn through on a dead connection. */
async function waitForNetwork(signal?: AbortSignal): Promise<void> {
  if (typeof navigator === "undefined" || navigator.onLine) return;
  await new Promise<void>((resolve) => {
    const done = () => {
      window.removeEventListener("online", done);
      signal?.removeEventListener("abort", done);
      resolve();
    };
    window.addEventListener("online", done);
    signal?.addEventListener("abort", done);
    setTimeout(done, 30_000);
  });
}

class UploadError extends Error {
  constructor(message: string, readonly retryable: boolean) {
    super(message);
  }
}

async function putChunk(uploadId: string, offset: number, body: Blob, signal: AbortSignal): Promise<void> {
  let lastError: unknown;
  for (let attempt = 0; attempt < 6; attempt += 1) {
    if (signal.aborted) throw new DOMException("Upload cancelled.", "AbortError");
    try {
      await waitForNetwork(signal);
      const response = await fetch(`/api/files/chunk?uploadId=${encodeURIComponent(uploadId)}&offset=${offset}`, {
        method: "PUT",
        headers: authHeaders(),
        body,
        signal,
      });
      if (response.ok) return;
      const failed = (await response.json().catch(() => ({}))) as { error?: string };
      const retryable = response.status >= 500 || response.status === 408 || response.status === 429;
      throw new UploadError(failed.error || "Upload interrupted.", retryable);
    } catch (error) {
      if ((error as { name?: string }).name === "AbortError") throw error;
      if (error instanceof UploadError && !error.retryable) throw error;
      lastError = error;
      await sleep(Math.min(8000, 400 * 2 ** attempt) + Math.random() * 250);
    }
  }
  throw lastError instanceof Error ? lastError : new Error("Upload interrupted. Check your connection and try again.");
}

/**
 * Uploads one file in parallel chunks. Each chunk retries with backoff, so a dropped connection pauses
 * the upload instead of failing it, and chunks that already arrived are never sent again.
 */
export async function uploadInChunks(
  file: File,
  meta: UploadMeta,
  onProgress?: (ratio: number, stats?: UploadStats) => void,
  options: UploadOptions = {},
): Promise<{ id: string }> {
  const controller = new AbortController();
  const onAbort = () => controller.abort();
  options.signal?.addEventListener("abort", onAbort);
  if (options.signal?.aborted) controller.abort();
  const signal = controller.signal;
  let uploadId = "";
  try {
    const init = await fetch("/api/files/upload", {
      method: "POST",
      headers: authHeaders(true),
      signal,
      body: JSON.stringify({ name: file.name, mime: file.type || "application/octet-stream", size: file.size, ...meta }),
    });
    const started = (await init.json().catch(() => ({}))) as { uploadId?: string; error?: string; chunkSize?: number; parallel?: number };
    if (!init.ok || !started.uploadId) throw new Error(started.error || "Upload could not start.");
    uploadId = started.uploadId;
    const chunkSize = Math.max(256 * 1024, Math.min(started.chunkSize ?? 1024 * 1024, 4 * 1024 * 1024));
    const parallel = Math.max(1, Math.min(started.parallel ?? 2, 6));

    const offsets: number[] = [];
    for (let at = 0; at < file.size; at += chunkSize) offsets.push(at);
    let sent = 0;
    const startedAt = Date.now();
    const report = () => {
      const seconds = Math.max(0.25, (Date.now() - startedAt) / 1000);
      onProgress?.(file.size ? sent / file.size : 1, { sent, total: file.size, bytesPerSecond: sent / seconds });
    };
    let next = 0;
    const worker = async () => {
      while (next < offsets.length) {
        const offset = offsets[next];
        next += 1;
        const slice = file.slice(offset, Math.min(file.size, offset + chunkSize));
        await putChunk(uploadId, offset, slice, signal);
        sent += slice.size;
        report();
      }
    };
    try {
      await Promise.all(Array.from({ length: Math.min(parallel, offsets.length) }, worker));
    } catch (error) {
      controller.abort();
      throw error;
    }

    const done = await fetch("/api/files/complete", {
      method: "POST",
      headers: authHeaders(true),
      body: JSON.stringify({ uploadId }),
    });
    const saved = (await done.json().catch(() => ({}))) as { id?: string; error?: string };
    if (!done.ok || !saved.id) throw new Error(saved.error || "Upload could not be saved.");
    onProgress?.(1, { sent: file.size, total: file.size, bytesPerSecond: 0 });
    return { id: saved.id };
  } catch (error) {
    if (uploadId) {
      await fetch("/api/files/cancel", {
        method: "POST",
        headers: authHeaders(true),
        body: JSON.stringify({ uploadId }),
      }).catch(() => undefined);
    }
    throw error;
  } finally {
    options.signal?.removeEventListener("abort", onAbort);
  }
}

export function formatBytes(value: number): string {
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(0)} KB`;
  if (value < 1024 * 1024 * 1024) return `${(value / (1024 * 1024)).toFixed(value < 10 * 1024 * 1024 ? 1 : 0)} MB`;
  return `${(value / (1024 * 1024 * 1024)).toFixed(1)} GB`;
}
