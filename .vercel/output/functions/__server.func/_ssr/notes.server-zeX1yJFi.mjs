import { y as uid } from "./pure-CVtbND6U.mjs";
import { O as requireActive, _ as loadMember, k as str, u as db } from "./kit.server-CcldLS29.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/notes.server-zeX1yJFi.js
/** Personal notepad. Every query is scoped by the verified session user id. */
var MAX_CONTENT = 4e5;
var MAX_NOTES = 500;
var textPreview = (html) => html.replace(/<[^>]*>/g, " ").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim().slice(0, 120);
async function listNotes(userId) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	return (await sql`select id, title, left(content, 600) as head, updated_at from notes where user_id = ${userId} order by updated_at desc limit ${MAX_NOTES}`).map((r) => ({
		id: str(r, "id"),
		title: str(r, "title"),
		preview: textPreview(str(r, "head")),
		updatedAt: str(r, "updated_at")
	}));
}
async function getNote(userId, id) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	const rows = await sql`select id, title, content, updated_at from notes where id = ${id} and user_id = ${userId}`;
	if (!rows[0]) throw new Error("Note not found.");
	return {
		id: str(rows[0], "id"),
		title: str(rows[0], "title"),
		content: str(rows[0], "content"),
		updatedAt: str(rows[0], "updated_at")
	};
}
async function saveNote(userId, input) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	const title = String(input.title ?? "").trim().slice(0, 160);
	const content = String(input.content ?? "");
	if (content.length > MAX_CONTENT) throw new Error("This note is too large to save. Split it into two notes.");
	if (input.id) {
		const rows = await sql`update notes set title = ${title}, content = ${content}, updated_at = now() where id = ${input.id} and user_id = ${userId} returning id, updated_at`;
		if (!rows[0]) throw new Error("Note not found.");
		return {
			id: str(rows[0], "id"),
			updatedAt: str(rows[0], "updated_at")
		};
	}
	const count = await sql`select count(*)::int as n from notes where user_id = ${userId}`;
	if (Number(count[0]?.n ?? 0) >= MAX_NOTES) throw new Error("You have reached the limit of 500 notes. Delete some first.");
	const id = uid("note");
	const rows = await sql`insert into notes (id, user_id, title, content) values (${id}, ${userId}, ${title}, ${content}) returning id, updated_at`;
	return {
		id,
		updatedAt: str(rows[0] ?? {}, "updated_at")
	};
}
async function deleteNote(userId, id) {
	const sql = await db();
	requireActive(await loadMember(sql, userId));
	await sql`delete from notes where id = ${id} and user_id = ${userId}`;
	return { ok: true };
}
//#endregion
export { deleteNote, getNote, listNotes, saveNote };
