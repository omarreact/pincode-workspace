import { canSeeProject, db, loadMember, logActivity, requireActive, str, type Row } from "./kit.server";
import { can } from "@/lib/workspace/permissions";
import { stash } from "./trash.server";

async function actor(userId: string) {
  const sql = await db();
  const me = requireActive(await loadMember(sql, userId));
  return { sql, me };
}

/** Admins only (by the permission table). Files of the project go to the file trash first. */
export async function deleteProject(userId: string, input: { id: string; confirmName: string }) {
  const { sql, me } = await actor(userId);
  const rows = await sql<Row>`select id, name, owner_id from projects where id = ${input.id} limit 1`;
  if (!rows[0]) return { ok: true };
  if (!can(me.role, "delete", "project", { userId: me.userId, ownerId: str(rows[0], "owner_id"), inProject: await canSeeProject(sql, me, input.id) })) {
    throw new Error("Your role cannot delete projects. Archive it instead.");
  }
  if (input.confirmName.trim() !== str(rows[0], "name")) throw new Error("Type the project name exactly to confirm.");
  await stash(sql, "project", input.id, str(rows[0], "name"), me.userId);
  await sql`update files set trashed_at = now() where project_id = ${input.id} and trashed_at is null`;
  await sql`delete from projects where id = ${input.id}`;
  await logActivity(sql, me.userId, "project.delete", "project", input.id, `Deleted project ${str(rows[0], "name")}`);
  return { ok: true };
}

export async function deleteTask(userId: string, input: { id: string }) {
  const { sql, me } = await actor(userId);
  const rows = await sql<Row>`select id, title, project_id, creator_id from tasks where id = ${input.id} limit 1`;
  if (!rows[0]) return { ok: true };
  const inProject = await canSeeProject(sql, me, str(rows[0], "project_id"));
  if (!can(me.role, "delete", "task", { userId: me.userId, ownerId: str(rows[0], "creator_id"), inProject })) {
    throw new Error("You can only delete tasks you created.");
  }
  await stash(sql, "task", input.id, str(rows[0], "title"), me.userId);
  await sql`delete from tasks where id = ${input.id}`;
  await logActivity(sql, me.userId, "task.delete", "task", input.id, `Deleted task ${str(rows[0], "title")}`, str(rows[0], "project_id"));
  return { ok: true };
}

/** Deletes a channel or direct conversation. Its media goes to the file trash; messages go with it. */
export async function deleteChannel(userId: string, input: { id: string }) {
  const { sql, me } = await actor(userId);
  const rows = await sql<Row>`select id, name, kind, project_id, created_by from channels where id = ${input.id} limit 1`;
  if (!rows[0]) return { ok: true };
  if (!can(me.role, "delete", "channel", { userId: me.userId, ownerId: str(rows[0], "created_by") })) {
    throw new Error("Only the person who started this chat or an administrator can delete it.");
  }
  await stash(sql, "channel", input.id, str(rows[0], "name"), me.userId);
  await sql`
    update files set trashed_at = now()
    where trashed_at is null and id in (select file_id from messages where channel_id = ${input.id} and file_id is not null)`;
  await sql`delete from channels where id = ${input.id}`;
  await logActivity(sql, me.userId, "channel.delete", "channel", input.id, `Deleted ${str(rows[0], "kind") === "dm" ? "conversation" : "channel"} ${str(rows[0], "name")}`);
  return { ok: true };
}
