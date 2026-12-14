/**
 * Self-hosted Better Auth for THIS app (server-only).
 *
 * Pre-wired for live preview + deploy — do not rewrite this file. To enable
 * local email/password, flip the flag in `./email-password` only (see auth skill).
 *
 * The app runs its own Better Auth at `/api/auth/*`, so the session cookie stays
 * on this app's own origin. Sign-in federates to the shared **Grok auth broker**
 * (`GROK_AUTH_ISSUER`) via the `genericOAuth` plugin — the broker brokers the
 * upstream sign-in methods (Google, X, …) and holds their shared secrets; this
 * app only holds its own client id/secret and names the upstream it wants via
 * each provider's `idp` hint.
 *
 * Tri-mode:
 *   - Deployed: the deployer injects a per-app `GROK_AUTH_*` + `BETTER_AUTH_URL`
 *     + `DATABASE_URL`, so real federated auth is persisted in Postgres.
 *   - Sandbox live preview: no injection -> falls back to the shared **preview
 *     client** (`./preview`) and derives the preview's `https://*.grok-sandbox.com`
 *     origin from the request, so real sign-in works (no demo users). Sessions
 *     and identities persist in the embedded PGLite DB (same DB as app data);
 *     the process restart wipes both. Live-preview iframe clients use a bearer
 *     token (partitioned cookies) — see `client.ts`.
 *   - Off (`VITE_AUTH_ENABLED=false`, the shipped default): no providers;
 *     `requireUserId` resolves a dev user with no database configured, and
 *     throws fail-closed once `DATABASE_URL` is set (see `verify.server.ts`).
 *
 * NEVER import this from client code — it pulls in `pg` + the preview secret +
 * server-only Better Auth internals. The client uses `@/lib/auth/client`;
 * components read the user via `@/lib/auth/use-current-user`; server functions get
 * a verified id via `@/lib/auth/middleware`.
 */
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { bearer, genericOAuth, twoFactor } from "better-auth/plugins";
import { tanstackStartCookies } from "better-auth/tanstack-start";
import { verifyTurnstile } from "./turnstile.server";
import { getCookie } from "@tanstack/react-start/server";
import { randomBytes } from "node:crypto";
import { Pool } from "pg";
import { ensureDbReady, getPglite, getSql } from "../db";
import { assertInsecureLanAllowed, lanOrigins, lanSignupAllowed, resolveDeploymentMode } from "../deploy-policy";
import { emailAndPasswordEnabled } from "./email-password";
import { mailConfigured, sendMail, verificationEmail, verificationRequired } from "./mail.server";
import { GATE_PROVIDER_ID, gateIdentitySessions } from "./gate-session.server";
import { GROK_PROVIDERS } from "./providers";
import { pgliteDialect } from "./pglite-dialect";
import {
  GROK_ISSUER_DEFAULT,
  PREVIEW_ALLOWED_HOSTS,
  PREVIEW_CLIENT_ID,
  PREVIEW_CLIENT_SECRET,
} from "./preview";

// Kick (and share) PGLite bootstrap as soon as the auth server module loads.
void ensureDbReady();

/**
 * Preview secret must outlive module reloads: PGLite (and its session rows) is
 * stored on `globalThis`, so an HMR re-eval of this file must NOT mint a new
 * signing secret or every existing session becomes invalid mid-dev. Process
 * restart clears both the secret and PGLite together.
 */
const globalAuthRef = globalThis as typeof globalThis & {
  __grokAuthPreviewSecret__?: string;
};
function previewAuthSecret(): string {
  globalAuthRef.__grokAuthPreviewSecret__ ??= randomBytes(32).toString("hex");
  return globalAuthRef.__grokAuthPreviewSecret__;
}

/** Read an env var, treating empty/whitespace as unset. */
const env = (key: string): string | undefined => {
  const value = process.env[key]?.trim();
  return value ? value : undefined;
};

// Explicit off-switch. The deployer sets `VITE_AUTH_ENABLED=true` when it
// provisions auth; set it to "false" to force auth off everywhere (dev user).
const authDisabled = env("VITE_AUTH_ENABLED") === "false";

// Broker federation creds: the deployer injects a per-app client when deployed;
// otherwise fall back to the shared live-preview client, which the broker accepts
// for any `*.grok-sandbox.com` callback (see `./preview`).
const grokIssuer = env("GROK_AUTH_ISSUER") ?? GROK_ISSUER_DEFAULT;
const grokClientId = env("GROK_AUTH_CLIENT_ID") ?? PREVIEW_CLIENT_ID;
const grokClientSecret = env("GROK_AUTH_CLIENT_SECRET") ?? PREVIEW_CLIENT_SECRET;

/** True when federated sign-in is active (real auth is enforced). */
export const authConfigured =
  !authDisabled && Boolean(grokClientId && grokClientSecret);

// This app's own Better Auth origin. When deployed the deployer injects the
// public URL. In the sandbox live preview there's no fixed URL (each preview gets
// a dynamic `*.grok-sandbox.com` host), so we hand Better Auth a dynamic baseURL:
// it derives the origin per-request from the (proxied) host, validated against the
// preview allowlist, which makes the OAuth `redirect_uri` the concrete preview URL
// the broker's preview client accepts.
const explicitBaseURL = env("BETTER_AUTH_URL");
// Explicit `string[]` (not a readonly tuple) — Better Auth's DynamicBaseURLConfig
// requires a mutable `allowedHosts: string[]`.
const previewAllowedHosts: string[] = [...PREVIEW_ALLOWED_HOSTS];
// Local `npm run dev` (port 8080 contract). Browsers may send Origin as any of
// these for the same server — trusting only `localhost` rejects `127.0.0.1` and
// breaks email/password with "Invalid origin".
const LOCAL_DEV_ORIGINS: string[] = [
  "http://localhost:8080",
  "http://127.0.0.1:8080",
  "http://[::1]:8080",
];
const baseURL = explicitBaseURL ?? {
  // Include loopback hosts so dynamic baseURL resolves for local email/password
  // (not only the preview wildcard).
  allowedHosts: [...previewAllowedHosts, "localhost", "127.0.0.1", "[::1]"],
  // `auto` → trust both http:// and https:// expansions of allowedHosts
  // (preview is https; local dev is http).
  protocol: "auto" as const,
  fallback: "http://localhost:8080",
};

// Origins Better Auth accepts on credentialed POSTs (sign-up/sign-in, etc.).
// Missing entries here surface as FORBIDDEN "Invalid origin".
// Hardened: when BETTER_AUTH_URL is set (deployed), trust ONLY that origin —
// loopback origins are a dev convenience and must not be trusted in production.
const trustedOrigins: string[] = explicitBaseURL
  ? [explicitBaseURL]
  : [
      // Host wildcards (matched against Origin's host)
      ...previewAllowedHosts,
      // Full-origin wildcards (matched against Origin)
      ...previewAllowedHosts.flatMap((host) => [`https://${host}`, `http://${host}`]),
      ...LOCAL_DEV_ORIGINS,
    ];

// Native GitHub sign-in (your own GitHub OAuth App — independent of the Grok broker).
// Enabled only when both credentials are set, so a deploy without them keeps working.
// Callback URL to register on GitHub: `<BETTER_AUTH_URL>/api/auth/callback/github`.
const githubClientId = env("GITHUB_CLIENT_ID");
const githubClientSecret = env("GITHUB_CLIENT_SECRET");
export const githubLoginConfigured = Boolean(githubClientId && githubClientSecret);

// Native Google sign-in (your own Google OAuth client). The Grok broker only accepts
// its shared preview client for sandbox hosts, so on a custom domain this is the
// way to offer Google. Redirect URI to register in Google Cloud Console:
// `<BETTER_AUTH_URL>/api/auth/callback/google`.
const googleClientId = env("GOOGLE_CLIENT_ID");
const googleClientSecret = env("GOOGLE_CLIENT_SECRET");
export const googleLoginConfigured = Boolean(googleClientId && googleClientSecret);

const databaseUrl = env("DATABASE_URL");
const deploymentMode = resolveDeploymentMode({
  explicit: env("DEPLOYMENT_MODE"),
  hasDatabaseUrl: Boolean(databaseUrl),
});
for (const origin of lanOrigins({ mode: deploymentMode, configured: env("LAN_ORIGINS") })) {
  if (!trustedOrigins.includes(origin)) trustedOrigins.push(origin);
  if (typeof baseURL !== "string") {
    try {
      const host = new URL(origin).hostname;
      if (!baseURL.allowedHosts.includes(host)) baseURL.allowedHosts.push(host);
    } catch {
      // Ignore a malformed origin; parseOriginList already filters most of these.
    }
  }
}
const insecureLan = env("AUTH_INSECURE_LAN") === "1" && deploymentMode === "lan";
assertInsecureLanAllowed({ enabled: insecureLan, baseUrl: explicitBaseURL ?? "http://192.168.1.8" });
const cookieSecure = !insecureLan;
// Shorter default for a hosted workspace: 24h, refreshed while the user is active.
const sessionHours = Number(env("SESSION_HOURS") || (deploymentMode === "lan" ? "12" : "24"));
const sessionSeconds = Number.isFinite(sessionHours) ? Math.min(24 * 30, Math.max(1, Math.round(sessionHours))) * 3600 : 12 * 3600;

// Static broker OAuth endpoints (skip OIDC discovery on every sign-in / callback).
// Discovery would cost an extra network hop to the broker before the popup can
// even redirect to Google/X — the live-preview popup felt stuck on the app for
// that whole round-trip. These paths match the broker's discovery document.
const issuerBase = grokIssuer.replace(/\/+$/, "");
const grokAuthorizationUrl = `${issuerBase}/api/auth/oauth2/authorize`;
const grokTokenUrl = `${issuerBase}/api/auth/oauth2/token`;
const grokUserInfoUrl = `${issuerBase}/api/auth/oauth2/userinfo`;

// Real Postgres when `DATABASE_URL` is set (deployed apps), else the app's
// embedded PGLite (preview) via a Kysely dialect — so Better Auth persists to the
// SAME DB as app data, including email/password users. Both use the Better Auth
// schema from `migrations/auth/0001_auth.sql`, copied into `migrations/` when
// the app turns sign-in on.
const database = databaseUrl
  ? new Pool({ connectionString: databaseUrl })
  : { dialect: pgliteDialect(() => getPglite()), type: "postgres" as const };

/** Session token cookie name — also read by the live-preview popup completion page. */
export const SESSION_TOKEN_COOKIE = "__Host-grok-auth.session_token";

// Built separately so the `betterAuth({...})` call stays easy to edit without
// breaking brackets (models often trip on the conditional plugin spread).
const grokOAuthPlugin = authConfigured
  ? genericOAuth({
      config: GROK_PROVIDERS.map(({ providerId, idp }) => ({
        providerId,
        clientId: grokClientId as string,
        clientSecret: grokClientSecret as string,
        // Prefer static endpoints over `discoveryUrl` so initiating (and
        // completing) OAuth does not wait on a broker discovery fetch.
        authorizationUrl: grokAuthorizationUrl,
        tokenUrl: grokTokenUrl,
        userInfoUrl: grokUserInfoUrl,
        scopes: ["openid", "profile", "email"],
        // `prompt: "login"` forces the broker to re-authenticate against the
        // upstream on every sign-in instead of silently reusing an existing
        // broker session. Combined with the broker sending Google
        // `prompt=select_account`, the user always gets the account chooser
        // and can pick (or switch) which account to sign in with.
        authorizationUrlParams: { idp, prompt: "login" },
      })),
    })
  : null;

// Fail closed: a hosted deployment must never sign sessions with a random
// per-instance fallback (sessions would not survive across serverless instances
// and the signing key would be unpredictable). Require a real secret instead.
const configuredSecret = env("BETTER_AUTH_SECRET");
if (deploymentMode !== "preview" && (!configuredSecret || configuredSecret.length < 32)) {
  throw new Error(
    "BETTER_AUTH_SECRET must be set to a random value of at least 32 characters (try: openssl rand -hex 32).",
  );
}
const rateLimitOn = deploymentMode !== "preview";

export const auth = betterAuth({
  baseURL,
  // Deployed apps inject BETTER_AUTH_SECRET. Preview: process-stable secret on
  // globalThis so HMR doesn't invalidate PGLite-backed sessions (see above).
  secret: configuredSecret ?? previewAuthSecret(),
  database,

  // CSRF / origin check for credentialed auth POSTs (email sign-up/sign-in, …).
  // See `trustedOrigins` construction above — must cover live preview hosts AND
  // local loopback variants, or clients get "Invalid origin".
  trustedOrigins,

  // Encrypt broker-issued OAuth tokens at rest, and treat the broker's upstreams
  // as trusted first-party identities. The broker owns identity and X emails are
  // synthetic/unverified, so WITHOUT this a login can fail with
  // `account_not_linked` (Better Auth refuses to attach an untrusted, unverified
  // identity to an existing user). Google and X carry DISTINCT emails, so this
  // never merges them into one user — they stay separate identities.
  account: {
    encryptOAuthTokens: true,
    accountLinking: {
      enabled: true,
      trustedProviders: [
        ...GROK_PROVIDERS.map((p) => p.providerId),
        GATE_PROVIDER_ID,
        // GitHub verifies the account email, so it is safe to link by email.
        "github",
        // Google verifies the account email too.
        "google",
      ],
      // Hardened: never attach a social identity to a local account whose email
      // is unverified. Otherwise someone could pre-register a victim's email with
      // a password they know, and the victim's later Google/GitHub sign-in would
      // be linked into that attacker-controlled account. Brand-new social users
      // and already-linked identities are unaffected.
      requireLocalEmailVerified: true,
    },
  },

  // Cache the session in the short-lived signed `session_data` cookie so reads
  // (incl. the client's `/get-session`) skip the DB — this shrinks the "loading"
  // window and reduces auth flicker. See the `auth` skill for the full
  // flicker-prevention guidance (gate on `isPending`; SSR the session).
  session: {
    expiresIn: sessionSeconds,
    updateAge: 60 * 60,
    // Short cache so a revoked session stops working within about a minute.
    cookieCache: { enabled: true, maxAge: Math.min(60, sessionSeconds) },
  },

  // GitHub OAuth (only when GITHUB_CLIENT_ID / GITHUB_CLIENT_SECRET are set).
  ...(githubLoginConfigured || googleLoginConfigured
    ? {
        socialProviders: {
          ...(githubLoginConfigured
            ? { github: { clientId: githubClientId as string, clientSecret: githubClientSecret as string } }
            : {}),
          ...(googleLoginConfigured
            ? { google: { clientId: googleClientId as string, clientSecret: googleClientSecret as string, prompt: "select_account" as const } }
            : {}),
        },
      }
    : {}),

  // Local email/password — toggled only via `./email-password` (not a plugin).
  ...(emailAndPasswordEnabled
    ? {
        emailAndPassword: {
          enabled: true,
          minPasswordLength: 12,
          maxPasswordLength: 128,
          // A password reset must kill every existing session of that account.
          revokeSessionsOnPasswordReset: true,
          // Only blocks sign-in when mail is configured AND EMAIL_VERIFICATION_REQUIRED=1.
          requireEmailVerification: verificationRequired(),
        },
        // Verification links are sent only when a mail service is configured.
        ...(mailConfigured()
          ? {
              emailVerification: {
                sendOnSignUp: true,
                sendOnSignIn: verificationRequired(),
                autoSignInAfterVerification: true,
                sendVerificationEmail: async ({ user, url }: { user: { email: string; name: string }; url: string }) => {
                  await sendMail(user.email, verificationEmail(user.name, url));
                },
              },
            }
          : {}),
      }
    : {}),

  // Shared, database-backed rate limiting (in-memory limits do not work across
  // serverless instances). Stricter rules on the credential endpoints.
  rateLimit: {
    enabled: rateLimitOn,
    window: 60,
    max: 100,
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 300, max: 8 },
      "/sign-up/email": { window: 3600, max: 6 },
      "/request-password-reset": { window: 900, max: 5 },
      "/two-factor/verify-totp": { window: 300, max: 8 },
      "/two-factor/verify-backup-code": { window: 300, max: 8 },
    },
  },

  // `__Host-` prefixed cookies: the browser REFUSES any same-named cookie that
  // carries a `Domain` attribute, so a sibling `*.grok.me` app cannot "toss" a
  // `Domain=.grok.me` session cookie onto this app. `__Host-` requires Secure +
  // Path=/ + no Domain; Better Auth otherwise uses `__Secure-` (which permits
  // Domain), so we drop its auto prefix (`useSecureCookies: false`) and set
  // Secure + the names ourselves. (Browsers allow Secure cookies on
  // `http://localhost`, so local dev still works.)
  advanced: {
    // Real client IP for rate limiting. `x-vercel-forwarded-for` is set by
    // Vercel's edge and cannot be spoofed by the client.
    ipAddress: { ipAddressHeaders: ["x-vercel-forwarded-for", "x-forwarded-for"] },
    useSecureCookies: false,
    defaultCookieAttributes: { secure: cookieSecure, sameSite: "lax", path: "/" },
    cookies: cookieSecure
      ? {
          session_token: { name: SESSION_TOKEN_COOKIE },
          session_data: { name: "__Host-grok-auth.session_data" },
          account_data: { name: "__Host-grok-auth.account_data" },
          dont_remember: { name: "__Host-grok-auth.dont_remember" },
        }
      : {
          session_token: { name: "pincode-auth.session_token" },
          session_data: { name: "pincode-auth.session_data" },
          account_data: { name: "pincode-auth.account_data" },
          dont_remember: { name: "pincode-auth.dont_remember" },
        },
  },
  hooks: {
    // Cloudflare Turnstile: credential and social sign-in endpoints need a fresh
    // captcha token (header `x-turnstile-token`) once TURNSTILE_SECRET_KEY is set.
    before: createAuthMiddleware(async (ctx) => {
      const guarded = ["/sign-in/email", "/sign-up/email", "/request-password-reset", "/sign-in/social"];
      if (!guarded.includes(ctx.path)) return;
      const headers = ctx.headers;
      const token = headers?.get("x-turnstile-token");
      const ip = headers?.get("x-vercel-forwarded-for") ?? headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? null;
      if (!(await verifyTurnstile(token, ip))) {
        throw new APIError("FORBIDDEN", { message: "Captcha check failed. Please try again.", code: "CAPTCHA_FAILED" });
      }
    }),
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          if (deploymentMode !== "lan") return { data: user };
          const sql = await getSql();
          const count = await sql<{ n: number }>`select count(*)::int as n from members`;
          const memberCount = Number(count[0]?.n ?? 0);
          const email = String(user.email ?? "").toLowerCase();
          const invite = await sql<{ id: string }>`
            select id from invites where lower(email) = ${email} and accepted_at is null limit 1
          `;
          if (!lanSignupAllowed({ mode: deploymentMode, memberCount, hasInvite: Boolean(invite[0]) })) {
            throw new Error("Ask an administrator for an invitation before creating an account.");
          }
          return { data: user };
        },
      },
    },
  },

  plugins: [
    gateIdentitySessions(),

    // One genericOAuth provider per upstream (when auth is on), all federating
    // to the broker with the SAME client and differing only by the `idp` hint.
    ...(grokOAuthPlugin ? [grokOAuthPlugin] : []),

    // Accept `Authorization: Bearer <session-token>` as an alternative to the
    // cookie. Needed for the LIVE PREVIEW: the app runs in an embedded iframe
    // where cookies are partitioned, so after popup sign-in it authenticates with
    // a bearer token instead (see `client.ts` / the `auth` skill). The hook only
    // fires when an Authorization header is present, so the cookie path
    // (deployed apps) is unaffected.
    bearer(),

    // Opt-in TOTP two-factor sign-in (Profile → Security). Nobody is forced to
    // use it, so no one can be locked out by deploying this.
    twoFactor({ issuer: "PINCODE IT Team Workspace" }),

    // Bridges Better Auth's Set-Cookie into TanStack Start responses. MUST be
    // last so it runs after every other plugin's hooks.
    tanstackStartCookies(),
  ],
});

export function readSessionToken(): string | null {
  return getCookie(SESSION_TOKEN_COOKIE) ?? getCookie("pincode-auth.session_token") ?? null;
}

// Re-exported for convenience; the array lives in the dependency-free
// `providers.ts` so the client can import it too.
export { GROK_PROVIDERS } from "./providers";
