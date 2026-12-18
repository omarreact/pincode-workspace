import type { z } from "zod";
import * as core from "../api.server";

/**
 * Same call shape as the admin app's `lib/control-plane/api.ts`, so the ported route handlers are
 * unchanged. The checks now come from `api.server.ts` (workspace session, owner or Super Admin,
 * same origin, CONTROL_PLANE_WRITES_ENABLED), and every successful write is added to the shared
 * activity feed.
 */
export { ControlPlaneError } from "../api.server";

/** Fields that identify what was changed. Values such as secrets or file contents are never logged. */
const IDENTITY_FIELDS = ["projectId", "project", "name", "repository", "repo", "domain", "deploymentId", "key", "target", "path", "branch"];

export function describeTarget(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const parts: string[] = [];
  for (const field of IDENTITY_FIELDS) {
    const value = (data as Record<string, unknown>)[field];
    if (typeof value === "string" && value) parts.push(`${field}=${value.slice(0, 120)}`);
  }
  return parts.join(" ");
}

export function actionName(request: Request): string {
  const path = new URL(request.url).pathname.replace(/^\/api\/infra\//, "").replace(/\/$/, "");
  return path.replace(/\//g, ".") || "action";
}

export async function read(request: Request, operation: () => Promise<unknown>) {
  return core.read(request, () => operation());
}

export async function mutate<T extends z.ZodType>(
  request: Request,
  schema: T,
  operation: (data: z.infer<T>, actor: string) => Promise<unknown>,
  status = 200,
) {
  const action = actionName(request);
  return core.mutate(request, schema, (data, actor) => operation(data, actor.id), {
    status,
    log: (data) => {
      const target = describeTarget(data);
      return { action, entityId: target || action, detail: `Infrastructure: ${action.replace(/\./g, " ")}${target ? ` (${target})` : ""}` };
    },
  });
}
