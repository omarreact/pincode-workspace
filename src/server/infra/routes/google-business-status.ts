import { NextResponse } from "@/server/infra/next-compat.server";
import { getUser } from "@/server/infra/auth.server";
import { gbpClientId, gbpClientSecret, getRemoteLocation, oauthReady } from "@/server/infra/google-business/server";
export async function GET() {
  if (!await getUser()) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const configured = Boolean(gbpClientId() && gbpClientSecret() &&
    process.env.GBP_LOCATION_ID && (process.env.GOOGLE_REFRESH_TOKEN || oauthReady()));
  if (!configured) return NextResponse.json({ connected: false, reason: "Google OAuth and location setup required", writesEnabled: false },
    { headers: { "Cache-Control": "no-store" } });
  try {
    const location = await getRemoteLocation();
    return NextResponse.json({ connected: true, location, writesEnabled: process.env.GBP_WRITES_ENABLED === "true" },
      { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ connected: false, reason: "Authorization or Business Profile access could not be verified",
      writesEnabled: false }, { headers: { "Cache-Control": "no-store" } });
  }
}
