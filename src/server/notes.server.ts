import { db, loadMember, requireActive, str, type Row } from "./kit.server";
import { uid } from "@/lib/workspace/pure";

/** Personal notepad. Every query is scoped by the verified session user id. */
const MAX_CONTENT = 400_000;
const MAX_NOTES = 500;

export type NoteSummary = { id: string; title: string; preview: string; updatedAt: string };
export type Note = { id: string; title: string; content: string; updatedAt: string };

const textPreview = (html: string) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);

export async function listNotes(userId: string): Promise<NoteSummary[]> {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select id, title, left(content, 600) as head, updated_at from notes where user_id = ${userId} order by updated_at desc limit ${MAX_NOTES}`;
  return rows.map((r) => ({ id: str(r, "id"), title: str(r, "title"), preview: textPreview(str(r, "head")), updatedAt: str(r, "updated_at") }));
}

export async function getNote(userId: string, id: string): Promise<Note> {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select id, title, content, updated_at from notes where id = ${id} and user_id = ${userId}`;
  if (!rows[0]) throw new Error("Note not found.");
  return { id: str(rows[0], "id"), title: str(rows[0], "title"), content: str(rows[0], "content"), updatedAt: str(rows[0], "updated_at") };
}

export async function saveNote(userId: string, input: { id?: string; title: string; content: string }): Promise<{ id: string; updatedAt: string }> {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const title = String(input.title ?? "").trim().slice(0, 160);
  const content = String(input.content ?? "");
  if (content.length > MAX_CONTENT) throw new Error("This note is too large to save. Split it into two notes.");
  if (input.id) {
    const rows = await sql<Row>`update notes set title = ${title}, content = ${content}, updated_at = now() where id = ${input.id} and user_id = ${userId} returning id, updated_at`;
    if (!rows[0]) throw new Error("Note not found.");
    return { id: str(rows[0], "id"), updatedAt: str(rows[0], "updated_at") };
  }
  const count = await sql<Row>`select count(*)::int as n from notes where user_id = ${userId}`;
  if (Number(count[0]?.n ?? 0) >= MAX_NOTES) throw new Error("You have reached the limit of 500 notes. Delete some first.");
  const id = uid("note");
  const rows = await sql<Row>`insert into notes (id, user_id, title, content) values (${id}, ${userId}, ${title}, ${content}) returning id, updated_at`;
  return { id, updatedAt: str(rows[0] ?? {}, "updated_at") };
}

export async function deleteNote(userId: string, id: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  await sql`delete from notes where id = ${id} and user_id = ${userId}`;
  return { ok: true };
}
