import { getSql, type Sql } from "@/lib/db";
import {
  PRIORITIES,
  PROJECT_STATUSES,
  TASK_STATUSES,
  isAdmin,
  uid,
} from "@/lib/workspace/pure";
import type { Channel, Doc, FileItem, FolderItem, Member, Project, Task } from "@/lib/workspace/types";

export type Row = Record<string, unknown>;

export async function db(): Promise<Sql> {
  return getSql();
}

export function str(row: Row, key: string): string {
  const value = row[key];
  if (value == null) return "";
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function strOrNull(row: Row, key: string): string | null {
  const value = row[key];
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString();
  return String(value);
}

export function num(row: Row, key: string): number {
  const value = row[key];
  if (typeof value === "number") return value;
  if (typeof value === "bigint") return Number(value);
  if (typeof value === "string" && value.trim() !== "") return Number(value) || 0;
  return 0;
}

export function bool(row: Row, key: string): boolean {
  const value = row[key];
  return value === true || value === "t" || value === "true" || value === 1;
}

export function instant(value: unknown): string {
  if (value == null || value === "") return "";
  if (value instanceof Date) return value.toISOString();
  const parsed = new Date(String(value));
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
  return String(value);
}

export function day(value: unknown): string | null {
  if (value == null || value === "") return null;
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  const raw = String(value);
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
  return null;
}

export function dateOrNull(value: unknown): string | null {
  if (value == null || value === "") return null;
  const raw = String(value).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error("Use a YYYY-MM-DD date.");
  return raw;
}

export function mustOne(value: string, allowed: readonly string[], label: string): string {
  if (!allowed.includes(value)) throw new Error(`Invalid ${label}.`);
  return value;
}

export function mapMember(row: Row): Member {
  return {
    userId: str(row, "user_id"),
    name: str(row, "name"),
    email: str(row, "email"),
    jobTitle: str(row, "job_title"),
    department: str(row, "department") || "General",
    role: str(row, "role"),
    status: str(row, "status"),
    avatarColor: str(row, "avatar_color") || "cyan",
    notifyTasks: bool(row, "notify_tasks"),
    notifyMentions: bool(row, "notify_mentions"),
    notifyFiles: bool(row, "notify_files"),
    lastActiveAt: strOrNull(row, "last_active_at"),
  };
}

export async function loadMember(sql: Sql, userId: string): Promise<Member | null> {
  const rows = await sql<Row>`select * from members where user_id = ${userId} limit 1`;
  return rows[0] ? mapMember(rows[0]) : null;
}

export function requireActive(member: Member | null): Member {
  if (!member) throw new Error("Finish workspace setup before continuing.");
  if (member.status === "pending") {
    throw new Error("Your account is waiting for an administrator to approve it.");
  }
  if (member.status !== "active") throw new Error("Your account is suspended.");
  return member;
}

export function assertWrite(member: Member) {
  if (member.role === "viewer") throw new Error("Your role is read-only.");
}

export function assertAdmin(member: Member) {
  if (!isAdmin(member.role)) throw new Error("Administrator access is required.");
}

export async function canSeeProject(sql: Sql, member: Member, projectId: string): Promise<boolean> {
  if (isAdmin(member.role)) return true;
  const rows = await sql<Row>`
    select 1 as ok from project_members
    where project_id = ${projectId} and user_id = ${member.userId}
    limit 1
  `;
  return rows.length > 0;
}

export async function assertSeeProject(sql: Sql, member: Member, projectId: string) {
  if (!(await canSeeProject(sql, member, projectId))) {
    throw new Error("You do not have access to that project.");
  }
}

export async function visibleProjectIds(sql: Sql, member: Member): Promise<string[] | "all"> {
  if (isAdmin(member.role)) return "all";
  const rows = await sql<Row>`select project_id from project_members where user_id = ${member.userId}`;
  return rows.map((row) => str(row, "project_id"));
}

export function inList(ids: string[], column: string, start: number): { clause: string; params: string[]; next: number } {
  if (ids.length === 0) return { clause: "false", params: [], next: start };
  const parts = ids.map((_, index) => `$${start + index}`);
  return { clause: `${column} in (${parts.join(", ")})`, params: ids, next: start + ids.length };
}

export async function logActivity(
  sql: Sql,
  userId: string,
  action: string,
  entity: string,
  entityId: string,
  detail: string,
  projectId?: string | null,
) {
  await sql`
    insert into activity (id, user_id, action, entity, entity_id, detail, project_id)
    values (${uid("act")}, ${userId}, ${action}, ${entity}, ${entityId}, ${detail.slice(0, 500)}, ${projectId ?? null})
  `;
  await sql`
    insert into audit_logs (id, user_id, action, detail)
    values (${uid("aud")}, ${userId}, ${action}, ${detail.slice(0, 500)})
  `;
}

export async function notify(
  sql: Sql,
  userId: string,
  kind: string,
  title: string,
  body: string,
  href: string,
) {
  if (!userId) return;
  await sql`
    insert into notifications (id, user_id, kind, title, body, href)
    values (${uid("ntf")}, ${userId}, ${kind}, ${title.slice(0, 180)}, ${body.slice(0, 400)}, ${href})
  `;
}

export async function taskEvent(sql: Sql, taskId: string, userId: string, action: string, detail: string) {
  await sql`
    insert into task_activity (id, task_id, user_id, action, detail)
    values (${uid("tac")}, ${taskId}, ${userId}, ${action}, ${detail.slice(0, 500)})
  `;
}

export async function fileEvent(sql: Sql, fileId: string | null, userId: string, action: string, detail: string) {
  await sql`
    insert into file_activity (id, file_id, user_id, action, detail)
    values (${uid("fac")}, ${fileId}, ${userId}, ${action}, ${detail.slice(0, 300)})
  `;
}

export async function joinPublicChannels(sql: Sql, userId: string) {
  const channels = await sql<Row>`select id from channels where is_private = false and project_id is null`;
  for (const channel of channels) {
    await sql`
      insert into channel_members (channel_id, user_id)
      values (${str(channel, "id")}, ${userId})
      on conflict (channel_id, user_id) do nothing
    `;
  }
}

export async function identity(sql: Sql, userId: string): Promise<{ name: string; email: string }> {
  const rows = await sql<Row>`select name, email from "user" where id = ${userId} limit 1`;
  if (!rows[0]) throw new Error("Account not found.");
  return { name: str(rows[0], "name") || "Teammate", email: str(rows[0], "email") };
}

export function projectHealth(status: string, overdue: number, done: number, total: number): string {
  if (status === "completed" || status === "archived") return "closed";
  if (status === "on_hold") return "paused";
  if (overdue > 0) return "at-risk";
  if (total > 0 && done === total) return "ready";
  return "steady";
}

export function cleanStatus(value: string, kind: "project" | "task"): string {
  return mustOne(value, kind === "project" ? PROJECT_STATUSES : TASK_STATUSES, "status");
}

export function cleanPriority(value: string): string {
  return mustOne(value, PRIORITIES, "priority");
}

export const PROJECT_COLORS = new Set(["cyan", "amber", "slate", "ok", "danger"]);

export function cleanColor(value: string): string {
  return PROJECT_COLORS.has(value) ? value : "cyan";
}

export function mapProject(row: Row): Project {
  const taskTotal = num(row, "task_total");
  const taskDone = num(row, "task_done");
  const overdue = num(row, "overdue");
  const status = str(row, "status");
  return {
    id: str(row, "id"),
    code: str(row, "code"),
    name: str(row, "name"),
    description: str(row, "description"),
    icon: str(row, "icon") || "folder",
    color: cleanColor(str(row, "color")),
    ownerId: str(row, "owner_id"),
    ownerName: str(row, "owner_name"),
    status,
    priority: str(row, "priority"),
    category: str(row, "category"),
    startDate: day(row.start_date),
    targetDate: day(row.target_date),
    technologies: str(row, "technologies"),
    githubRepo: str(row, "github_repo"),
    isSample: bool(row, "is_sample"),
    taskTotal,
    taskDone,
    overdue,
    health: projectHealth(status, overdue, taskDone, taskTotal),
    memberCount: num(row, "member_count"),
    updatedAt: instant(row.updated_at),
  };
}

const PROJECT_SELECT = `
  p.*,
  coalesce(ow.name, '') as owner_name,
  (select count(*)::int from tasks t where t.project_id = p.id and t.parent_id is null) as task_total,
  (select count(*)::int from tasks t where t.project_id = p.id and t.parent_id is null and t.status = 'completed') as task_done,
  (select count(*)::int from tasks t where t.project_id = p.id and t.parent_id is null and t.status <> 'completed' and t.due_date is not null and t.due_date < current_date) as overdue,
  (select count(*)::int from project_members pm where pm.project_id = p.id) as member_count
`;

export async function queryProjects(sql: Sql, where: string, params: unknown[]): Promise<Project[]> {
  const rows = await sql.query<Row>(
    `select ${PROJECT_SELECT}
     from projects p
     left join members ow on ow.user_id = p.owner_id
     where ${where}
     order by p.updated_at desc`,
    params,
  );
  return rows.map(mapProject);
}

export function mapTask(row: Row): Task {
  return {
    id: str(row, "id"),
    projectId: str(row, "project_id"),
    projectName: str(row, "project_name"),
    projectCode: str(row, "project_code"),
    parentId: strOrNull(row, "parent_id"),
    title: str(row, "title"),
    description: str(row, "description"),
    kind: str(row, "kind") || "task",
    status: str(row, "status"),
    priority: str(row, "priority"),
    assigneeId: strOrNull(row, "assignee_id"),
    assigneeName: strOrNull(row, "assignee_name"),
    creatorId: str(row, "creator_id"),
    startDate: day(row.start_date),
    dueDate: day(row.due_date),
    estimateMinutes: num(row, "estimate_minutes"),
    actualMinutes: num(row, "actual_minutes"),
    tags: str(row, "tags"),
    recur: str(row, "recur"),
    githubRef: str(row, "github_ref"),
    position: num(row, "position"),
    subtaskTotal: num(row, "sub_total"),
    subtaskDone: num(row, "sub_done"),
    createdAt: instant(row.created_at),
    updatedAt: instant(row.updated_at),
  };
}

const TASK_SELECT = `
  t.*,
  p.name as project_name,
  p.code as project_code,
  am.name as assignee_name,
  (select count(*)::int from tasks s where s.parent_id = t.id) as sub_total,
  (select count(*)::int from tasks s where s.parent_id = t.id and s.status = 'completed') as sub_done
`;

export async function queryTasks(sql: Sql, where: string, params: unknown[], order = "t.position asc, t.updated_at desc"): Promise<Task[]> {
  const rows = await sql.query<Row>(
    `select ${TASK_SELECT}
     from tasks t
     join projects p on p.id = t.project_id
     left join members am on am.user_id = t.assignee_id
     where ${where}
     order by ${order}`,
    params,
  );
  return rows.map(mapTask);
}

export function mapChannel(row: Row, memberIds: string[], selfId: string, names: Map<string, string>): Channel {
  const kind = str(row, "kind");
  const others = memberIds.filter((id) => id !== selfId).map((id) => names.get(id) || "Teammate");
  const display = kind === "dm" ? others[0] || "Direct message" : kind === "group" ? str(row, "name") : `#${str(row, "name")}`;
  return {
    id: str(row, "id"),
    name: str(row, "name"),
    kind,
    projectId: strOrNull(row, "project_id"),
    description: str(row, "description"),
    isPrivate: bool(row, "is_private"),
    isSample: bool(row, "is_sample"),
    unread: num(row, "unread"),
    memberIds,
    display,
    lastBody: row.last_body ? str(row, "last_body").slice(0, 120) : null,
    lastAt: row.last_at ? new Date(String(row.last_at)).toISOString() : null,
    lastAuthor: row.last_author ? str(row, "last_author") : null,
  };
}

export function mapDoc(row: Row, withBody: boolean): Doc {
  return {
    id: str(row, "id"),
    projectId: strOrNull(row, "project_id"),
    parentId: strOrNull(row, "parent_id"),
    title: str(row, "title"),
    category: str(row, "category"),
    body: withBody ? str(row, "body") : "",
    ownerId: str(row, "owner_id"),
    ownerName: str(row, "owner_name"),
    starred: bool(row, "starred"),
    updatedAt: instant(row.updated_at),
  };
}

export function mapFile(row: Row): FileItem {
  return {
    id: str(row, "id"),
    folderId: strOrNull(row, "folder_id"),
    projectId: strOrNull(row, "project_id"),
    name: str(row, "name"),
    mime: str(row, "mime"),
    sizeBytes: num(row, "size_bytes"),
    ownerId: str(row, "owner_id"),
    ownerName: str(row, "owner_name"),
    starred: bool(row, "starred"),
    version: num(row, "version") || 1,
    trashedAt: row.trashed_at == null ? null : instant(row.trashed_at),
    updatedAt: instant(row.updated_at),
  };
}

export function mapFolder(row: Row): FolderItem {
  return {
    id: str(row, "id"),
    parentId: strOrNull(row, "parent_id"),
    name: str(row, "name"),
    projectId: strOrNull(row, "project_id"),
    ownerId: str(row, "owner_id"),
  };
}

