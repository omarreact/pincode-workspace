import { getUser, getOrigin } from "@/server/infra/auth.server";
import { NextResponse } from "@/server/infra/next-compat.server";
export const errorJson = (message: string, status: number) => NextResponse.json(
  { error: message }, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
export async function protectGoogleBusiness(request: Request, write = false) {
  const user = await getUser();
  if (!user) return { ok: false as const, response: errorJson("GitHub Super Admin sign-in required.", 401) };
  if (write) {
    let origin: string;
    try { origin = getOrigin(); } catch { return { ok: false as const, response: errorJson("APP_ORIGIN is not configured.", 503) }; }
    if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site") {
      return { ok: false as const, response: errorJson("Cross-origin request rejected.", 403) };
    }
    if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json") {
      return { ok: false as const, response: errorJson("JSON body required.", 415) };
    }
  }
  return { ok: true as const, user };
}
