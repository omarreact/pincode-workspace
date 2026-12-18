import { NextResponse, requestCookie } from "@/server/infra/next-compat.server";
import { timingSafeEqual } from "node:crypto";
import { getUser, getOrigin } from "@/server/infra/auth.server";
import { GBP_CALLBACK_PATH, gbpClientId, gbpClientSecret, persistRefreshToken, auditGBP } from "@/server/infra/google-business/server";
const validState = (a: string, b: string) => a.length === b.length &&
  a.length === 64 && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export async function GET(request: Request) {
  const actor = await getUser();
  if (!actor) return new NextResponse("Administrator login required.", { status: 401 });
  let origin: string;
  try { origin = getOrigin(); } catch { return new NextResponse("APP_ORIGIN is not configured.", { status: 503 }); }
  const url = new URL(request.url);
  const received = url.searchParams.get("state") || "";
  const stored = requestCookie(request, "pincode_gbp_oauth_state") || "";
  if (!validState(received, stored)) return new NextResponse("OAuth security check failed.", { status: 403 });
  const code = url.searchParams.get("code");
  if (!code || url.searchParams.has("error")) return new NextResponse("Google authorization was declined or incomplete.", { status: 400 });
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code, client_id: gbpClientId(),
      client_secret: gbpClientSecret(),
      redirect_uri: origin + GBP_CALLBACK_PATH,
      grant_type: "authorization_code",
    }),
    signal: AbortSignal.timeout(12000), cache: "no-store",
  }).catch(() => null);
  if (!response?.ok) return new NextResponse("Google OAuth exchange failed; verify consent and callback settings.", { status: 502 });
  const token = await response.json() as { refresh_token?: string };
  if (!token.refresh_token) return new NextResponse("Google did not issue an offline refresh token. Reconnect with consent.", { status: 400 });
  try {
    await persistRefreshToken(token.refresh_token, process.env.GBP_ACCOUNT_ID || "");
    await auditGBP("oauth_connected", actor.id, { account: "google_business_profile" });
  } catch { return new NextResponse("Could not securely store Google credentials.", { status: 503 }); }
  const done = NextResponse.redirect(origin + "/infra/google-business?connection=complete");
  done.cookies.set("pincode_gbp_oauth_state", "", {
    httpOnly: true, secure: !origin.startsWith("http://localhost"), sameSite: "lax",
    path: GBP_CALLBACK_PATH, maxAge: 0,
  });
  done.headers.set("Cache-Control", "no-store");
  return done;
}
