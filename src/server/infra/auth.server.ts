import { getRequest } from "@tanstack/react-start/server";
import { ControlPlaneError, requireInfra } from "./api.server";

/**
 * Replaces the admin app's `lib/auth.ts` for the ported Infrastructure code. The admin app had its
 * own GitHub sign-in and JWT cookie; here the caller is the signed-in workspace member, and only
 * the owner (GitHub id on GITHUB_ALLOWED_IDS) and Super Admins are accepted.
 */
export type User = { id: string; login: string; avatar?: string };

/** The Infrastructure user for this request, or null when signed out or not allowed. */
export async function getUser(): Promise<User | null> {
  try {
    const actor = await requireInfra();
    return { id: actor.id, login: actor.login };
  } catch {
    return null;
  }
}

export async function requireUser(): Promise<User> {
  const user = await getUser();
  if (!user) throw new ControlPlaneError(401, "unauthorized", "Please sign in as the owner or a Super Admin.");
  return user;
}

/**
 * The public origin that state-changing requests must come from. BETTER_AUTH_URL when set
 * (the workspace's canonical address), otherwise the origin of the current request.
 */
export function getOrigin(): string {
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) {
    const parsed = new URL(configured);
    if (parsed.protocol === "https:" || (parsed.protocol === "http:" && ["localhost", "127.0.0.1"].includes(parsed.hostname))) return parsed.origin;
  }
  const request = getRequest();
  if (!request) throw new Error("Application origin is not configured");
  return new URL(request.url).origin;
}
