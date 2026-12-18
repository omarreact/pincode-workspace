import { NextResponse } from "@/server/infra/next-compat.server";
import { randomBytes } from "node:crypto";
import { getUser, getOrigin } from "@/server/infra/auth.server";
import { GBP_CALLBACK_PATH, gbpClientId, oauthReady } from "@/server/infra/google-business/server";
export async function GET() {
  if (!await getUser()) return new NextResponse("Sign in as the authorized administrator.", { status: 401 });
  if (!oauthReady()) return new NextResponse("Configure Google OAuth, Firestore and GBP_TOKEN_ENCRYPTION_KEY first.", { status: 503 });
  let origin: string;
  try { origin = getOrigin(); } catch { return new NextResponse("APP_ORIGIN is not configured.", { status: 503 }); }
  const state = randomBytes(32).toString("hex");
  const params = new URLSearchParams({
    client_id: gbpClientId(),
    redirect_uri: origin + GBP_CALLBACK_PATH,
    response_type: "code", scope: "https://www.googleapis.com/auth/business.manage",
    access_type: "offline", prompt: "consent", state,
  });
  const response = NextResponse.redirect("https://accounts.google.com/o/oauth2/v2/auth?" + params);
  response.cookies.set("pincode_gbp_oauth_state", state, {
    httpOnly: true, secure: !origin.startsWith("http://localhost"), sameSite: "lax",
    path: GBP_CALLBACK_PATH, maxAge: 600,
  });
  response.headers.set("Cache-Control", "no-store");
  return response;
}
