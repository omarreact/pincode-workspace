import { db, loadMember, logActivity, requireActive, str, type Row } from "./kit.server";
import type { Sql } from "@/lib/db";
import { isAdmin, uid } from "@/lib/workspace/pure";

export type TrashKind = "project" | "task" | "channel";
type Step = { table: string; rows: unknown[] };
type Payload = { steps: Step[]; fileIds: string[] };

// Fixed list of tables: names are never taken from input.
const TABLES = new Set([
  "projects", "project_members", "milestones", "tasks", "task_collaborators", "task_comments", "task_dependencies", "task_activity",
  "documents", "document_revisions", "channels", "channel_members", "messages", "message_reactions",
]);

async function grab(sql: Sql, table: string, where: string, params: unknown[]): Promise<unknown[]> {
  if (!TABLES.has(table)) throw new Error("Unexpected table.");
  const res = await sql.query<Row>(`select coalesce(jsonb_agg(to_jsonb(t)), '[]'::jsonb) as rows from ${table} t where ${where}`, params);
  const raw = res[0]?.rows;
  const value = typeof raw === "string" ? JSON.parse(raw) : raw;
  return Array.isArray(value) ? value : [];
}

const ids = (rows: unknown[], key = "id") => rows.map((r) => String((r as Record<string, unknown>)[key]));

async function taskSteps(sql: Sql, tasks: unknown[]): Promise<Step[]> {
  const t = ids(tasks);
  if (!t.length) return [];
  return [
    { table: "tasks", rows: tasks },
    { table: "task_collaborators", rows: await grab(sql, "task_collaborators", "task_id = any($1)", [t]) },
    { table: "task_comments", rows: await grab(sql, "task_comments", "task_id = any($1)", [t]) },
    { table: "task_dependencies", rows: await grab(sql, "task_dependencies", "task_id = any($1) or depends_on_id = any($1)", [t]) },
    { table: "task_activity", rows: await grab(sql, "task_activity", "task_id = any($1)", [t]) },
  ];
}

async function channelSteps(sql: Sql, channels: unknown[]): Promise<{ steps: Step[]; fileIds: string[] }> {
  const c = ids(channels);
  if (!c.length) return { steps: [], fileIds: [] };
  const messages = await grab(sql, "messages", "channel_id = any($1)", [c]);
  const m = ids(messages);
  return {
    steps: [
      { table: "channels", rows: channels },
      { table: "channel_members", rows: await grab(sql, "channel_members", "channel_id = any($1)", [c]) },
      { table: "messages", rows: messages },
      { table: "message_reactions", rows: m.length ? await grab(sql, "message_reactions", "message_id = any($1)", [m]) : [] },
    ],
    fileIds: messages.map((r) => (r as Record<string, unknown>).file_id).filter((x): x is string => typeof x === "string" && x !== ""),
  };
}

/** Saves a copy of what a delete is about to remove. Call before deleting. */
export async function stash(sql: Sql, kind: TrashKind, refId: string, label: string, deletedBy: string): Promise<void> {
  const payload: Payload = { steps: [], fileIds: [] };
  if (kind === "project") {
    payload.steps.push({ table: "projects", rows: await grab(sql, "projects", "id = $1", [refId]) });
    payload.steps.push({ table: "project_members", rows: await grab(sql, "project_members", "project_id = $1", [refId]) });
    payload.steps.push({ table: "milestones", rows: await grab(sql, "milestones", "project_id = $1", [refId]) });
    payload.steps.push(...(await taskSteps(sql, await grab(sql, "tasks", "project_id = $1", [refId]))));
    const docs = await grab(sql, "documents", "project_id = $1", [refId]);
    if (docs.length) {
      payload.steps.push({ table: "documents", rows: docs });
      payload.steps.push({ table: "document_revisions", rows: await grab(sql, "document_revisions", "document_id = any($1)", [ids(docs)]) });
    }
    const chans = await channelSteps(sql, await grab(sql, "channels", "project_id = $1", [refId]));
    payload.steps.push(...chans.steps);
    payload.fileIds.push(...chans.fileIds);
    const files = await sql<Row>`select id from files where project_id = ${refId}`;
    payload.fileIds.push(...files.map((f) => str(f, "id")));
  } else if (kind === "task") {
    // The task and every subtask under it.
    let layer = await grab(sql, "tasks", "id = $1", [refId]);
    const all: unknown[] = [];
    while (layer.length && all.length < 5000) {
      all.push(...layer);
      layer = await grab(sql, "tasks", "parent_id = any($1)", [ids(layer)]);
    }
    payload.steps.push(...(await taskSteps(sql, all)));
  } else {
    const chans = await channelSteps(sql, await grab(sql, "channels", "id = $1", [refId]));
    payload.steps.push(...chans.steps);
    payload.fileIds.push(...chans.fileIds);
  }
  await sql`
    insert into trash (id, kind, ref_id, label, deleted_by, payload)
    values (${uid("trs")}, ${kind}, ${refId}, ${label.slice(0, 200)}, ${deletedBy}, ${JSON.stringify(payload)}::jsonb)`;
}

async function purgeExpired(sql: Sql) {
  await sql`delete from trash where expires_at < now()`;
}

export async function listTrash(userId: string) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  await purgeExpired(sql);
  const rows = isAdmin(me.role)
    ? await sql<Row>`select t.id, t.kind, t.label, t.deleted_at, t.expires_at, m.name as who from trash t left join members m on m.user_id = t.deleted_by order by t.deleted_at desc limit 200`
    : await sql<Row>`select t.id, t.kind, t.label, t.deleted_at, t.expires_at, m.name as who from trash t left join members m on m.user_id = t.deleted_by where t.deleted_by = ${me.userId} order by t.deleted_at desc limit 200`;
  return rows.map((r) => ({ id: str(r, "id"), kind: str(r, "kind"), label: str(r, "label"), deletedAt: str(r, "deleted_at"), expiresAt: str(r, "expires_at"), by: str(r, "who") }));
}

export async function restoreTrash(userId: string, input: { id: string }) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select * from trash where id = ${input.id} limit 1`;
  if (!rows[0]) throw new Error("This item is no longer in the trash.");
  if (!isAdmin(me.role) && str(rows[0], "deleted_by") !== me.userId) throw new Error("Only the person who deleted it or an administrator can restore it.");
  const raw = rows[0].payload;
  const payload = (typeof raw === "string" ? JSON.parse(raw) : raw) as Payload;
  const kind = str(rows[0], "kind");
  const first = payload.steps[0]?.rows[0] as Record<string, unknown> | undefined;
  if (first) {
    const exists = await sql.query<Row>(`select 1 as ok from ${kind === "project" ? "projects" : kind === "task" ? "tasks" : "channels"} where id = $1`, [String(first.id)]);
    if (exists.length) throw new Error("An item with this id already exists.");
  }
  if (kind === "task" && first?.project_id) {
    const parent = await sql<Row>`select 1 as ok from projects where id = ${String(first.project_id)}`;
    if (!parent.length) throw new Error("Restore the project first.");
  }
  for (const step of payload.steps) {
    if (!TABLES.has(step.table) || step.rows.length === 0) continue;
    await sql.query(`insert into ${step.table} select * from jsonb_populate_recordset(null::${step.table}, $1::jsonb) on conflict do nothing`, [JSON.stringify(step.rows)]);
  }
  if (payload.fileIds.length) await sql.query("update files set trashed_at = null where id = any($1)", [payload.fileIds]);
  await sql`delete from trash where id = ${input.id}`;
  await logActivity(sql, me.userId, `${kind}.restore`, kind, str(rows[0], "ref_id"), `Restored ${kind} ${str(rows[0], "label")}`);
  return { ok: true };
}

export async function purgeTrash(userId: string, input: { id: string }) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  if (!isAdmin(me.role)) throw new Error("Administrator access is required.");
  await sql`delete from trash where id = ${input.id}`;
  await logActivity(sql, me.userId, "trash.purge", "trash", input.id, "Permanently removed a deleted item");
  return { ok: true };
}
