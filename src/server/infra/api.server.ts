import { z } from "zod";
import { requireUserId } from "@/lib/auth/verify.server";
import { applyEnvAliases } from "@/lib/infra/env-aliases";
import { infraAllowed, parseAllowedGithubIds, sameOriginMutation } from "@/lib/infra/access";
import { db, loadMember, logActivity, type Row } from "@/server/kit.server";
import { hydrateSavedKeys } from "@/server/integrations.server";
import type { Member } from "@/lib/workspace/types";

/**
 * Request guard and JSON helpers for every Infrastructure API route (`/api/infra/**`).
 * Ported from the admin app's `lib/control-plane/api.ts`: same error shape, same write gate,
 * but the caller is the signed-in workspace member, and only owners and Super Admins pass.
 */
export class ControlPlaneError extends Error {
  constructor(
    public status: number,
    public code: string,
    message: string,
    public retryAfter?: string,
  ) {
    super(message);
  }
}

export type InfraActor = { id: string; member: Member; login: string };

const noStore = { "Cache-Control": "no-store" };

export function json(body: unknown, init: { status?: number; headers?: Record<string, string> } = {}): Response {
  return Response.json(body, { status: init.status ?? 200, headers: { ...noStore, ...(init.headers ?? {}) } });
}

export function failure(error: unknown): Response {
  if (error instanceof z.ZodError) {
    return json(
      { error: "Invalid input", code: "validation", issues: error.issues.map((x) => ({ field: x.path.join("."), message: x.message })) },
      { status: 400 },
    );
  }
  if (error instanceof ControlPlaneError) {
    return json({ error: error.message, code: error.code }, { status: error.status, headers: error.retryAfter ? { "Retry-After": error.retryAfter } : {} });
  }
  if (error instanceof Error && error.message === "Unauthorized") {
    return json({ error: "Please sign in.", code: "unauthorized" }, { status: 401 });
  }
  const status = (error as { status?: unknown })?.status;
  if (typeof status === "number" && status >= 400 && status < 500 && error instanceof Error) {
    return json({ error: error.message, code: "request" }, { status });
  }
  console.error("[infra] Operation failed", error instanceof Error ? error.name : "unknown");
  return json({ error: "Operation failed", code: "internal" }, { status: 500 });
}

export async function githubIdsOf(userId: string): Promise<string[]> {
  const sql = await db();
  const rows = await sql<Row>`select "accountId" as account_id from "account" where "userId" = ${userId} and "providerId" = 'github'`;
  return rows.map((r) => String(r.account_id));
}

/** True when this member may use Infrastructure. Never throws for a missing member. */
export async function hasInfraAccess(userId: string): Promise<boolean> {
  const sql = await db();
  const member = await loadMember(sql, userId);
  if (!member) return false;
  const ids = await githubIdsOf(userId);
  return infraAllowed({ role: member.role, status: member.status, githubIds: ids, allowList: parseAllowedGithubIds(process.env.GITHUB_ALLOWED_IDS) });
}

/** Resolve and authorize the caller from the request's session cookie. */
export async function requireInfra(): Promise<InfraActor> {
  const userId = await requireUserId();
  await hydrateSavedKeys();
  applyEnvAliases(process.env);
  const sql = await db();
  const member = await loadMember(sql, userId);
  if (!member) throw new ControlPlaneError(403, "forbidden", "Finish workspace setup before continuing.");
  const ids = await githubIdsOf(userId);
  if (!infraAllowed({ role: member.role, status: member.status, githubIds: ids, allowList: parseAllowedGithubIds(process.env.GITHUB_ALLOWED_IDS) })) {
    throw new ControlPlaneError(403, "forbidden", "Infrastructure is only for the owner and Super Admins.");
  }
  return { id: userId, member, login: member.name || member.email };
}

function expectedOrigins(request: Request): string[] {
  const out = new Set<string>([new URL(request.url).origin]);
  const configured = process.env.BETTER_AUTH_URL?.trim();
  if (configured) {
    try {
      out.add(new URL(configured).origin);
    } catch {
      /* ignore a malformed value; the request origin still applies */
    }
  }
  return [...out];
}

/** Same-origin check for a state-changing request. Throws 403 when it fails. */
export function assertSameOrigin(request: Request) {
  const ok = sameOriginMutation(
    { origin: request.headers.get("origin"), secFetchSite: request.headers.get("sec-fetch-site") },
    expectedOrigins(request),
  );
  if (!ok) throw new ControlPlaneError(403, "csrf", "Cross-origin operation refused");
}

/**
 * Authenticate an Infrastructure request. Mutations also need a same-origin request and,
 * like the old admin app, `CONTROL_PLANE_WRITES_ENABLED=true` unless `writeGate` is false
 * (features with their own gate, such as cPanel or GitHub file writes).
 */
export async function authenticate(request: Request, mutation: boolean, writeGate = true): Promise<InfraActor> {
  const actor = await requireInfra();
  if (mutation) {
    assertSameOrigin(request);
    if (writeGate && process.env.CONTROL_PLANE_WRITES_ENABLED !== "true") {
      throw new ControlPlaneError(503, "disabled", "Control-plane writes are disabled by the server");
    }
  }
  return actor;
}

/** Write an Infrastructure action to the shared activity feed. Never pass secret values. */
export async function recordInfra(actorId: string, action: string, entityId: string, detail: string, projectId?: string | null) {
  try {
    const sql = await db();
    await logActivity(sql, actorId, `infra.${action}`, "infrastructure", entityId.slice(0, 200), detail, projectId ?? null);
  } catch (error) {
    console.error("[infra] activity log failed", error instanceof Error ? error.name : "unknown");
  }
}

export type MutateOptions<T> = {
  status?: number;
  writeGate?: boolean;
  /** Activity entry for this action. Return null to skip. */
  log?: (data: T, result: unknown) => { action: string; entityId: string; detail: string; projectId?: string | null } | null;
};

export async function mutate<T extends z.ZodType>(
  request: Request,
  schema: T,
  operation: (data: z.infer<T>, actor: InfraActor) => Promise<unknown>,
  options: MutateOptions<z.infer<T>> = {},
): Promise<Response> {
  try {
    const actor = await authenticate(request, true, options.writeGate ?? true);
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      throw new ControlPlaneError(415, "content_type", "Use application/json");
    }
    const input = await request.text();
    if (input.length > 80000) throw new ControlPlaneError(413, "too_large", "Request body is too large");
    let data: unknown;
    try {
      data = JSON.parse(input);
    } catch {
      throw new ControlPlaneError(400, "json", "Invalid JSON body");
    }
    const parsed = schema.parse(data);
    const result = await operation(parsed, actor);
    const entry = options.log?.(parsed, result);
    if (entry) await recordInfra(actor.id, entry.action, entry.entityId, entry.detail, entry.projectId);
    return json(result, { status: options.status ?? 200 });
  } catch (error) {
    return failure(error);
  }
}

export async function read(request: Request, operation: (actor: InfraActor) => Promise<unknown>): Promise<Response> {
  try {
    const actor = await authenticate(request, false);
    return json(await operation(actor));
  } catch (error) {
    return failure(error);
  }
}
