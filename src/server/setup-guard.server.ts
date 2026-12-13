import { createHash, timingSafeEqual } from "node:crypto";
import { resolveDeploymentMode } from "../lib/deploy-policy.ts";

/**
 * First-run setup guard.
 *
 * Whoever completes setup first becomes Super Admin. On a public hosted site
 * that must not be "whoever gets there first" — and an email allow-list is not
 * enough, because email addresses are not verified at sign-up. So hosted setup
 * requires a one-time SETUP_TOKEN that only the owner knows.
 *
 *  - "open":   preview/dev or private LAN with no token configured.
 *  - "token":  SETUP_TOKEN is configured; it must be supplied.
 *  - "locked": hosted deployment with no SETUP_TOKEN — setup is refused (fail closed).
 */
export type SetupMode = "open" | "token" | "locked";

export function setupMode(env: Record<string, string | undefined> = process.env): SetupMode {
  const token = env.SETUP_TOKEN?.trim();
  if (token) return "token";
  const mode = resolveDeploymentMode({
    explicit: env.DEPLOYMENT_MODE,
    hasDatabaseUrl: Boolean(env.DATABASE_URL?.trim()),
  });
  return mode === "hosted" ? "locked" : "open";
}

function digest(value: string): Buffer {
  return createHash("sha256").update(value).digest();
}

/** Throws unless setup is allowed for this request. Constant-time token check. */
export function assertSetupAllowed(supplied: string | undefined, env: Record<string, string | undefined> = process.env): void {
  const mode = setupMode(env);
  if (mode === "open") return;
  if (mode === "locked") {
    throw new Error("Setup is locked. The site owner must set SETUP_TOKEN on the server first.");
  }
  const expected = env.SETUP_TOKEN?.trim() ?? "";
  if (!supplied || !timingSafeEqual(digest(supplied.trim()), digest(expected))) {
    throw new Error("The setup code is not correct.");
  }
}
