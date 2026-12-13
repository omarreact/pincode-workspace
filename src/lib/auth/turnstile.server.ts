/** Server-side Cloudflare Turnstile verification (Siteverify). */
const SECRET = (process.env.TURNSTILE_SECRET_KEY ?? "").trim();
export const turnstileRequired = SECRET.length > 0;

export async function verifyTurnstile(token: string | null | undefined, ip: string | null): Promise<boolean> {
  if (!turnstileRequired) return true;
  if (!token || token.length > 2048) return false;
  try {
    const body = new URLSearchParams({ secret: SECRET, response: token });
    if (ip) body.set("remoteip", ip);
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    });
    const json = (await res.json()) as { success?: boolean };
    return json.success === true;
  } catch {
    return false; // fail closed
  }
}
