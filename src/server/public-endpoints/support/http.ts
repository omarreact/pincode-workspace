import { publicOrigin } from "./schema";

export class SupportError extends Error {
  constructor(public status: number, message: string) { super(message); }
}
export function response(request: Request, data: unknown, status = 200) {
  const origin = publicOrigin(request.headers.get("origin"));
  return Response.json(data, { status, headers: {
    "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff", "Vary": "Origin",
    ...(origin ? { "Access-Control-Allow-Origin": origin } : {}),
    ...(status === 429 ? { "Retry-After": "3600" } : {}),
  } });
}
export function preflight(request: Request) {
  const origin = publicOrigin(request.headers.get("origin"));
  if (!origin) return response(request, { error: "This website cannot send requests here." }, 403);
  return new Response(null, { status: 204, headers: {
    "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "600", "Vary": "Origin",
  } });
}
export async function readInput(request: Request): Promise<unknown> {
  if (!publicOrigin(request.headers.get("origin"))) throw new SupportError(403, "This website cannot send requests here.");
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") throw new SupportError(415, "JSON is required.");
  const reader = request.body?.getReader();
  if (!reader) throw new SupportError(400, "Request is empty.");
  let size = 0; const chunks: Uint8Array[] = [];
  try {
    while (true) {
      const part = await reader.read(); if (part.done) break;
      size += part.value.byteLength;
      if (size > 40000) { await reader.cancel(); throw new SupportError(413, "Message is too long."); }
      chunks.push(part.value);
    }
    return JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch (error) {
    if (error instanceof SupportError) throw error;
    throw new SupportError(400, "Please check your message and try again.");
  } finally { reader.releaseLock(); }
}
export function failure(request: Request, error: unknown) {
  return response(request, { error: error instanceof SupportError ? error.message :
    "Support is temporarily unavailable. Please email pincodeit.com.bd@gmail.com." },
    error instanceof SupportError ? error.status : 503);
}
