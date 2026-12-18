import { NextResponse } from "@/server/infra/next-compat.server";
import { getOrigin } from "@/server/infra/auth.server";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { getActor, type Actor } from "@/server/infra/agency/permissions";
import type { AgencyRole } from "@/server/infra/types/agency";

export class AgencyError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}
export function json(data: unknown, status = 200) {
  return NextResponse.json(data, { status, headers: { "Cache-Control": "no-store" } });
}
export function fail(error: unknown) {
  if (error instanceof AgencyError) return json({ error: error.message, code: error.code }, error.status);
  console.error("[agency-operations] Unexpected operation error", error instanceof Error ? error.name : "unknown");
  return json({ error: "Agency operation unavailable", code: "unavailable" }, 503);
}
export async function authorize(request: Request, roles: AgencyRole[], mutation = false) {
  const actor = await getActor();
  if (!actor) throw new AgencyError(401, "unauthorized", "Please sign in");
  if (!roles.includes(actor.role)) throw new AgencyError(403, "forbidden", "Insufficient permissions");
  if (actor.role === "project_manager") {
    const member = await agencyDb().doc("tenants/pincode/members/" + actor.uid).get();
    if (member.data()?.role !== "project_manager" || member.data()?.active !== true)
      throw new AgencyError(403, "membership", "Internal agency membership required");
  }
  if (mutation) {
    if (request.headers.get("origin") !== getOrigin() ||
        request.headers.get("sec-fetch-site") === "cross-site") {
      throw new AgencyError(403, "origin", "Cross-origin write refused");
    }
    if (process.env.AGENCY_OPERATIONS_ENABLED !== "true") {
      throw new AgencyError(503, "disabled", "Agency write operations are disabled by configuration");
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      throw new AgencyError(415, "content_type", "JSON required");
    }
  }
  return actor;
}
export async function payload(request: Request): Promise<unknown> {
  const body = await request.text();
  if (body.length > 16000) throw new AgencyError(413, "payload", "Payload too large");
  try { return JSON.parse(body); } catch { throw new AgencyError(400, "json", "Invalid JSON"); }
}
export function auditRecord(actor: Actor, action: string, tenantId: string, entityId: string, at: number) {
  return {
    actorId: actor.uid, actorRole: actor.role, action, tenantId, entityId,
    at, origin: "agency", // No personal data or provider secrets in the append-only record.
  };
}
export function assertRevision(value: unknown, revision: number) {
  if (value !== revision) throw new AgencyError(409, "conflict", "Record changed. Refresh and retry.");
}
export function reservedTenant(id: string) {
  if (id === "pincode" || id === "admin" || id === "system")
    throw new AgencyError(400, "reserved", "This organization slug is reserved");
}

/** Project roles are checked by project membership, without granting agency-wide CRM access. */
export async function projectMutationActor(request: Request, roles: AgencyRole[]) {
  const actor = await getActor();
  if (!actor) throw new AgencyError(401, "unauthorized", "Please sign in");
  if (!roles.includes(actor.role)) throw new AgencyError(403, "forbidden", "Insufficient permissions");
  let origin: string;
  try { origin = getOrigin(); }
  catch { throw new AgencyError(503, "configuration", "Application origin is not configured"); }
  if (request.headers.get("origin") !== origin || request.headers.get("sec-fetch-site") === "cross-site")
    throw new AgencyError(403, "origin", "Cross-origin write refused");
  if (process.env.AGENCY_OPERATIONS_ENABLED !== "true")
    throw new AgencyError(503, "disabled", "Agency write operations are disabled by configuration");
  if (request.headers.get("content-type")?.split(";")[0].trim() !== "application/json")
    throw new AgencyError(415, "content_type", "JSON required");
  return actor;
}
