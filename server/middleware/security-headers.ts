/**
 * Security headers for every response (Nitro global middleware, auto-registered
 * via `serverDir: "./server"` in vite.config.ts).
 *
 * The CSP keeps `'unsafe-inline'` for scripts because the framework streams
 * inline hydration scripts without a nonce; everything else is locked down:
 * no framing (clickjacking), no plugins, no foreign form posts, no <base> abuse.
 * `https://grok.com` is allowed for the platform's branding script.
 * Cloudinary (Infrastructure → Media, owner-only): the browser uploads straight to
 * `https://api.cloudinary.com` with a short-lived signature from `/api/infra/media/sign`,
 * and plays uploaded videos from `https://res.cloudinary.com`.
 * Agency deliverables (Infrastructure → Agency OS, owner-only): the browser PUTs the file to a 10-minute
 * signed Google Cloud Storage URL on `https://storage.googleapis.com` from `/api/infra/agency/deliverables`.
 * Exact hosts only, no wildcards.
 */
const CSP = [
  "default-src 'self'",
  "script-src 'self' 'unsafe-inline' https://grok.com https://challenges.cloudflare.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self' data:",
  "img-src 'self' data: blob: https:",
  "media-src 'self' blob: https://res.cloudinary.com",
  "connect-src 'self' https://grok.com https://www.googleapis.com https://api.cloudinary.com https://storage.googleapis.com",
  "frame-src https://challenges.cloudflare.com",
  "worker-src 'self' blob:",
  "manifest-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
  "upgrade-insecure-requests",
].join("; ");

const HEADERS: Record<string, string> = {
  "content-security-policy": CSP,
  "strict-transport-security": "max-age=63072000; includeSubDomains; preload",
  "x-content-type-options": "nosniff",
  "x-frame-options": "DENY",
  "referrer-policy": "strict-origin-when-cross-origin",
  "permissions-policy": "camera=(self), microphone=(self), display-capture=(self), geolocation=(), payment=(), usb=(), interest-cohort=()",
  "cross-origin-opener-policy": "same-origin",
  "cross-origin-resource-policy": "same-origin",
  // Keep the private workspace out of Google and other search engines.
  "x-robots-tag": "noindex, nofollow, noarchive, nosnippet, noimageindex",
};

export default async function securityHeadersMiddleware(
  _event: unknown,
  next: () => unknown | Promise<unknown>,
): Promise<unknown> {
  const result = await next();
  if (!(result instanceof Response)) return result;
  const headers = new Headers(result.headers);
  for (const [name, value] of Object.entries(HEADERS)) {
    if (!headers.has(name)) headers.set(name, value);
  }
  return new Response(result.body, {
    status: result.status,
    statusText: result.statusText,
    headers,
  });
}
