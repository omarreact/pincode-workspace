/**
 * One table for who may do what. The server checks it before every create,
 * update or delete, and the screens use the same table to show or hide buttons.
 *
 * Scope meaning:
 *   "all"     any record
 *   "project" records in projects the person belongs to (admins: every project)
 *   "own"     only records the person created
 *   "none"    not allowed
 */
export type Scope = "all" | "project" | "own" | "none";
export type Action = "create" | "read" | "update" | "delete";

export const RESOURCES = [
  "member",
  "project",
  "task",
  "document",
  "file",
  "channel",
  "message",
  "media",
  "meeting",
  "note",
  "license",
  "integration",
  "audit",
] as const;
export type Resource = (typeof RESOURCES)[number];

export const RESOURCE_LABEL: Record<Resource, string> = {
  member: "Members",
  project: "Projects",
  task: "Tasks",
  document: "Documents",
  file: "Files",
  channel: "Chat channels and conversations",
  message: "Chat messages",
  media: "Chat media",
  meeting: "Meetings",
  note: "Notepad",
  license: "Licenses",
  integration: "Integrations and keys",
  audit: "Audit log",
};

type Row = Record<Action, Scope>;
const row = (create: Scope, read: Scope, update: Scope, del: Scope): Row => ({ create, read, update, delete: del });

const ADMIN: Record<Resource, Row> = {
  member: row("all", "all", "all", "all"),
  project: row("all", "all", "all", "all"),
  task: row("all", "all", "all", "all"),
  document: row("all", "all", "all", "all"),
  file: row("all", "all", "all", "all"),
  channel: row("all", "all", "all", "all"),
  message: row("all", "all", "all", "all"),
  media: row("all", "all", "all", "all"),
  meeting: row("all", "all", "all", "all"),
  note: row("own", "own", "own", "own"),
  license: row("all", "all", "all", "all"),
  integration: row("all", "all", "all", "all"),
  audit: row("none", "all", "none", "none"),
};

/** Super Admin = Administrator, plus the only role that can delete other members. */
const SUPER: Record<Resource, Row> = { ...ADMIN, integration: row("all", "all", "all", "all") };

const MANAGER: Record<Resource, Row> = {
  member: row("none", "all", "none", "none"),
  project: row("all", "project", "project", "none"),
  task: row("project", "project", "project", "project"),
  document: row("project", "project", "own", "own"),
  file: row("project", "project", "own", "own"),
  channel: row("all", "project", "own", "own"),
  message: row("all", "project", "own", "own"),
  media: row("all", "project", "own", "own"),
  meeting: row("all", "all", "own", "own"),
  note: row("own", "own", "own", "own"),
  license: row("none", "none", "none", "none"),
  integration: row("none", "none", "none", "none"),
  audit: row("none", "none", "none", "none"),
};

const MAKER: Record<Resource, Row> = {
  member: row("none", "all", "none", "none"),
  project: row("none", "project", "none", "none"),
  task: row("project", "project", "project", "own"),
  document: row("project", "project", "own", "own"),
  file: row("project", "project", "own", "own"),
  channel: row("all", "project", "own", "own"),
  message: row("all", "project", "own", "own"),
  media: row("all", "project", "own", "own"),
  meeting: row("all", "all", "own", "own"),
  note: row("own", "own", "own", "own"),
  license: row("none", "none", "none", "none"),
  integration: row("none", "none", "none", "none"),
  audit: row("none", "none", "none", "none"),
};

const VIEWER: Record<Resource, Row> = {
  member: row("none", "all", "none", "none"),
  project: row("none", "project", "none", "none"),
  task: row("none", "project", "none", "none"),
  document: row("none", "project", "none", "none"),
  file: row("none", "project", "none", "none"),
  channel: row("none", "project", "none", "none"),
  message: row("none", "project", "none", "none"),
  media: row("none", "project", "none", "none"),
  meeting: row("none", "all", "none", "none"),
  note: row("own", "own", "own", "own"),
  license: row("none", "none", "none", "none"),
  integration: row("none", "none", "none", "none"),
  audit: row("none", "none", "none", "none"),
};

export const MATRIX: Record<string, Record<Resource, Row>> = {
  super_admin: SUPER,
  admin: ADMIN,
  project_manager: MANAGER,
  developer: MAKER,
  designer: MAKER,
  viewer: VIEWER,
};

export const SCOPE_LABEL: Record<Scope, string> = { all: "Any", project: "Own projects", own: "Own items", none: "No" };

export function scopeOf(role: string, resource: Resource, action: Action): Scope {
  return MATRIX[role]?.[resource]?.[action] ?? "none";
}

/**
 * Does this role allow the action on this record?
 * `ownerId` is who created it; `inProject` says whether the person belongs to its project.
 * Deleting members is limited to Super Admin even though Administrators can manage them.
 */
export function can(
  role: string,
  action: Action,
  resource: Resource,
  ctx: { userId?: string; ownerId?: string | null; inProject?: boolean } = {},
): boolean {
  if (resource === "member" && action === "delete" && role !== "super_admin") return false;
  const scope = scopeOf(role, resource, action);
  if (scope === "all") return true;
  if (scope === "none") return false;
  if (scope === "own") return Boolean(ctx.userId) && ctx.ownerId === ctx.userId;
  return ctx.inProject === true || (Boolean(ctx.userId) && ctx.ownerId === ctx.userId);
}
