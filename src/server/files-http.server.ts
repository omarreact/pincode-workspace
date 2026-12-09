import { createReadStream } from "node:fs";
import { Readable } from "node:stream";
import { getSql } from "@/lib/db";
import { requireUserId } from "@/lib/auth/verify.server";
import { assertAllowedFile, previewKind } from "@/lib/workspace/pure";
import { prepareUpload, commitStoredFile, loadDownloadable } from "./comms.server";
import { beginUpload, cancelUpload, finishUpload, openDownload, writeUploadChunk } from "./storage.server";

export async function userFromRequest(request: Request): Promise<string> {
  const header = request.headers.get("authorization");
  const bearer = header?.toLowerCase().startsWith("bearer ") ? header.slice(7).trim() : undefined;
  const queryToken = new URL(request.url).searchParams.get("access_token") ?? undefined;
  return requireUserId(bearer || queryToken);
}

export async function handleUploadInit(request: Request): Promise<Response> {
  const userId = await userFromRequest(request);
  const body = (await request.json()) as {
    name?: string;
    mime?: string;
    size?: number;
    folderId?: string;
    projectId?: string;
    taskId?: string;
    replaceId?: string;
    category?: "files" | "chat-files" | "attachments";
  };
  const name = assertAllowedFile(body.name ?? "");
  const size = Number(body.size);
  if (!Number.isFinite(size) || size <= 0) return Response.json({ error: "Choose a file." }, { status: 400 });
  await prepareUpload(userId, { name, size, projectId: body.projectId, taskId: body.taskId, folderId: body.folderId });
  const session = beginUpload({
    userId,
    name,
    mime: (body.mime || "application/octet-stream").slice(0, 120),
    size,
    folderId: body.folderId,
    projectId: body.projectId,
    taskId: body.taskId,
    replaceId: body.replaceId,
    category: body.category === "chat-files" || body.category === "attachments" ? body.category : "files",
  });
  return Response.json({ uploadId: session.id, size: session.size });
}

export async function handleUploadChunk(request: Request): Promise<Response> {
  const userId = await userFromRequest(request);
  const url = new URL(request.url);
  const uploadId = url.searchParams.get("uploadId") ?? "";
  const offset = Number(url.searchParams.get("offset") ?? "0");
  const bytes = Buffer.from(await request.arrayBuffer());
  if (!bytes.length) return Response.json({ error: "Empty chunk." }, { status: 400 });
  const progress = await writeUploadChunk(uploadId, userId, offset, bytes);
  return Response.json(progress);
}

export async function handleUploadComplete(request: Request): Promise<Response> {
  const userId = await userFromRequest(request);
  const body = (await request.json()) as { uploadId?: string };
  const finished = await finishUpload(body.uploadId ?? "", userId);
  const saved = await commitStoredFile(userId, {
    name: finished.session.name,
    mime: finished.session.mime,
    folderId: finished.session.folderId,
    projectId: finished.session.projectId,
    taskId: finished.session.taskId,
    replaceId: finished.session.replaceId,
    stored: finished.stored,
  });
  return Response.json(saved);
}

export async function handleUploadCancel(request: Request): Promise<Response> {
  const userId = await userFromRequest(request);
  const body = (await request.json()) as { uploadId?: string };
  await cancelUpload(body.uploadId ?? "", userId);
  return Response.json({ ok: true });
}

export async function handleDownload(request: Request): Promise<Response> {
  const userId = await userFromRequest(request);
  const id = new URL(request.url).searchParams.get("id") ?? "";
  const file = await loadDownloadable(userId, id);
  const opened = await openDownload(file);
  const headers = new Headers({
    "content-type": file.mime || "application/octet-stream",
    "content-length": String(opened.size),
    "content-disposition": `${previewKind(file.name, file.mime) === "none" ? "attachment" : "inline"}; filename="${encodeURIComponent(file.name)}"`,
    "cache-control": "private, no-store",
  });
  if (opened.kind === "buffer") return new Response(opened.bytes, { headers });
  const stream = createReadStream(opened.filePath);
  return new Response(Readable.toWeb(stream) as ReadableStream, { headers });
}

export async function storageHealth(): Promise<{ ok: boolean; error?: string }> {
  try {
    await getSql();
    return { ok: true };
  } catch (error) {
    return { ok: false, error: error instanceof Error ? error.message : "unavailable" };
  }
}
