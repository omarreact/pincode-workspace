import { r as __exportAll } from "../_runtime.mjs";
import { t as __exportAll$1 } from "./rolldown-runtime-D7D4PA-g.mjs";
import { a as getSql } from "./db-DvjccJjn.mjs";
import { d as isAdmin, i as TASK_STATUSES, n as PRIORITIES, r as PROJECT_STATUSES, y as uid } from "./pure-CVtbND6U.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/kit.server-CcldLS29.js
var kit_server_CcldLS29_exports = /* @__PURE__ */ __exportAll({
	A: () => strOrNull,
	C: () => mapMember,
	D: () => queryTasks,
	E: () => queryProjects,
	M: () => visibleProjectIds,
	O: () => requireActive,
	S: () => mapFolder,
	T: () => num,
	_: () => loadMember,
	a: () => canSeeProject,
	b: () => mapDoc,
	c: () => cleanStatus,
	d: () => fileEvent,
	f: () => identity,
	g: () => kit_server_exports,
	h: () => joinPublicChannels,
	i: () => bool,
	j: () => taskEvent,
	k: () => str,
	l: () => dateOrNull,
	m: () => instant,
	n: () => assertSeeProject,
	o: () => cleanColor,
	p: () => inList,
	r: () => assertWrite,
	s: () => cleanPriority,
	t: () => assertAdmin,
	u: () => db,
	v: () => logActivity,
	w: () => notify,
	x: () => mapFile,
	y: () => mapChannel
});
var kit_server_exports = /* @__PURE__ */ __exportAll$1({
	PROJECT_COLORS: () => PROJECT_COLORS,
	assertAdmin: () => assertAdmin,
	assertSeeProject: () => assertSeeProject,
	assertWrite: () => assertWrite,
	bool: () => bool,
	canSeeProject: () => canSeeProject,
	cleanColor: () => cleanColor,
	cleanPriority: () => cleanPriority,
	cleanStatus: () => cleanStatus,
	dateOrNull: () => dateOrNull,
	day: () => day,
	db: () => db,
	fileEvent: () => fileEvent,
	identity: () => identity,
	inList: () => inList,
	instant: () => instant,
	joinPublicChannels: () => joinPublicChannels,
	loadMember: () => loadMember,
	logActivity: () => logActivity,
	mapChannel: () => mapChannel,
	mapDoc: () => mapDoc,
	mapFile: () => mapFile,
	mapFolder: () => mapFolder,
	mapMember: () => mapMember,
	mapProject: () => mapProject,
	mapTask: () => mapTask,
	mustOne: () => mustOne,
	notify: () => notify,
	num: () => num,
	projectHealth: () => projectHealth,
	queryProjects: () => queryProjects,
	queryTasks: () => queryTasks,
	requireActive: () => requireActive,
	str: () => str,
	strOrNull: () => strOrNull,
	taskEvent: () => taskEvent,
	visibleProjectIds: () => visibleProjectIds
});
async function db() {
	return getSql();
}
function str(row, key) {
	const value = row[key];
	if (value == null) return "";
	if (value instanceof Date) return value.toISOString();
	return String(value);
}
function strOrNull(row, key) {
	const value = row[key];
	if (value == null || value === "") return null;
	if (value instanceof Date) return value.toISOString();
	return String(value);
}
function num(row, key) {
	const value = row[key];
	if (typeof value === "number") return value;
	if (typeof value === "bigint") return Number(value);
	if (typeof value === "string" && value.trim() !== "") return Number(value) || 0;
	return 0;
}
function bool(row, key) {
	const value = row[key];
	return value === true || value === "t" || value === "true" || value === 1;
}
function instant(value) {
	if (value == null || value === "") return "";
	if (value instanceof Date) return value.toISOString();
	const parsed = new Date(String(value));
	if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
	return String(value);
}
function day(value) {
	if (value == null || value === "") return null;
	if (value instanceof Date) return value.toISOString().slice(0, 10);
	const raw = String(value);
	if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10);
	return null;
}
function dateOrNull(value) {
	if (value == null || value === "") return null;
	const raw = String(value).slice(0, 10);
	if (!/^\d{4}-\d{2}-\d{2}$/.test(raw)) throw new Error("Use a YYYY-MM-DD date.");
	return raw;
}
function mustOne(value, allowed, label) {
	if (!allowed.includes(value)) throw new Error(`Invalid ${label}.`);
	return value;
}
function mapMember(row) {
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
		lastActiveAt: strOrNull(row, "last_active_at")
	};
}
async function loadMember(sql, userId) {
	const rows = await sql`select * from members where user_id = ${userId} limit 1`;
	return rows[0] ? mapMember(rows[0]) : null;
}
function requireActive(member) {
	if (!member) throw new Error("Finish workspace setup before continuing.");
	if (member.status === "pending") throw new Error("Your account is waiting for an administrator to approve it.");
	if (member.status !== "active") throw new Error("Your account is suspended.");
	return member;
}
function assertWrite(member) {
	if (member.role === "viewer") throw new Error("Your role is read-only.");
}
function assertAdmin(member) {
	if (!isAdmin(member.role)) throw new Error("Administrator access is required.");
}
async function canSeeProject(sql, member, projectId) {
	if (isAdmin(member.role)) return true;
	return (await sql`
    select 1 as ok from project_members
    where project_id = ${projectId} and user_id = ${member.userId}
    limit 1
  `).length > 0;
}
async function assertSeeProject(sql, member, projectId) {
	if (!await canSeeProject(sql, member, projectId)) throw new Error("You do not have access to that project.");
}
async function visibleProjectIds(sql, member) {
	if (isAdmin(member.role)) return "all";
	return (await sql`select project_id from project_members where user_id = ${member.userId}`).map((row) => str(row, "project_id"));
}
function inList(ids, column, start) {
	if (ids.length === 0) return {
		clause: "false",
		params: [],
		next: start
	};
	return {
		clause: `${column} in (${ids.map((_, index) => `$${start + index}`).join(", ")})`,
		params: ids,
		next: start + ids.length
	};
}
async function logActivity(sql, userId, action, entity, entityId, detail, projectId) {
	await sql`
    insert into activity (id, user_id, action, entity, entity_id, detail, project_id)
    values (${uid("act")}, ${userId}, ${action}, ${entity}, ${entityId}, ${detail.slice(0, 500)}, ${projectId ?? null})
  `;
	await sql`
    insert into audit_logs (id, user_id, action, detail)
    values (${uid("aud")}, ${userId}, ${action}, ${detail.slice(0, 500)})
  `;
}
async function notify(sql, userId, kind, title, body, href) {
	if (!userId) return;
	await sql`
    insert into notifications (id, user_id, kind, title, body, href)
    values (${uid("ntf")}, ${userId}, ${kind}, ${title.slice(0, 180)}, ${body.slice(0, 400)}, ${href})
  `;
}
async function taskEvent(sql, taskId, userId, action, detail) {
	await sql`
    insert into task_activity (id, task_id, user_id, action, detail)
    values (${uid("tac")}, ${taskId}, ${userId}, ${action}, ${detail.slice(0, 500)})
  `;
}
async function fileEvent(sql, fileId, userId, action, detail) {
	await sql`
    insert into file_activity (id, file_id, user_id, action, detail)
    values (${uid("fac")}, ${fileId}, ${userId}, ${action}, ${detail.slice(0, 300)})
  `;
}
async function joinPublicChannels(sql, userId) {
	const channels = await sql`select id from channels where is_private = false and project_id is null`;
	for (const channel of channels) await sql`
      insert into channel_members (channel_id, user_id)
      values (${str(channel, "id")}, ${userId})
      on conflict (channel_id, user_id) do nothing
    `;
}
async function identity(sql, userId) {
	const rows = await sql`select name, email from "user" where id = ${userId} limit 1`;
	if (!rows[0]) throw new Error("Account not found.");
	return {
		name: str(rows[0], "name") || "Teammate",
		email: str(rows[0], "email")
	};
}
function projectHealth(status, overdue, done, total) {
	if (status === "completed" || status === "archived") return "closed";
	if (status === "on_hold") return "paused";
	if (overdue > 0) return "at-risk";
	if (total > 0 && done === total) return "ready";
	return "steady";
}
function cleanStatus(value, kind) {
	return mustOne(value, kind === "project" ? PROJECT_STATUSES : TASK_STATUSES, "status");
}
function cleanPriority(value) {
	return mustOne(value, PRIORITIES, "priority");
}
var PROJECT_COLORS = /* @__PURE__ */ new Set([
	"cyan",
	"amber",
	"slate",
	"ok",
	"danger"
]);
function cleanColor(value) {
	return PROJECT_COLORS.has(value) ? value : "cyan";
}
function mapProject(row) {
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
		updatedAt: instant(row.updated_at)
	};
}
var PROJECT_SELECT = `
  p.*,
  coalesce(ow.name, '') as owner_name,
  (select count(*)::int from tasks t where t.project_id = p.id and t.parent_id is null) as task_total,
  (select count(*)::int from tasks t where t.project_id = p.id and t.parent_id is null and t.status = 'completed') as task_done,
  (select count(*)::int from tasks t where t.project_id = p.id and t.parent_id is null and t.status <> 'completed' and t.due_date is not null and t.due_date < current_date) as overdue,
  (select count(*)::int from project_members pm where pm.project_id = p.id) as member_count
`;
async function queryProjects(sql, where, params) {
	return (await sql.query(`select ${PROJECT_SELECT}
     from projects p
     left join members ow on ow.user_id = p.owner_id
     where ${where}
     order by p.updated_at desc`, params)).map(mapProject);
}
function mapTask(row) {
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
		updatedAt: instant(row.updated_at)
	};
}
var TASK_SELECT = `
  t.*,
  p.name as project_name,
  p.code as project_code,
  am.name as assignee_name,
  (select count(*)::int from tasks s where s.parent_id = t.id) as sub_total,
  (select count(*)::int from tasks s where s.parent_id = t.id and s.status = 'completed') as sub_done
`;
async function queryTasks(sql, where, params, order = "t.position asc, t.updated_at desc") {
	return (await sql.query(`select ${TASK_SELECT}
     from tasks t
     join projects p on p.id = t.project_id
     left join members am on am.user_id = t.assignee_id
     where ${where}
     order by ${order}`, params)).map(mapTask);
}
function mapChannel(row, memberIds, selfId, names) {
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
		display
	};
}
function mapDoc(row, withBody) {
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
		updatedAt: instant(row.updated_at)
	};
}
function mapFile(row) {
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
		updatedAt: instant(row.updated_at)
	};
}
function mapFolder(row) {
	return {
		id: str(row, "id"),
		parentId: strOrNull(row, "parent_id"),
		name: str(row, "name"),
		projectId: strOrNull(row, "project_id"),
		ownerId: str(row, "owner_id")
	};
}
//#endregion
export { strOrNull as A, mapMember as C, queryTasks as D, queryProjects as E, visibleProjectIds as M, requireActive as O, mapFolder as S, num as T, loadMember as _, canSeeProject as a, mapDoc as b, cleanStatus as c, fileEvent as d, identity as f, kit_server_CcldLS29_exports as g, joinPublicChannels as h, bool as i, taskEvent as j, str as k, dateOrNull as l, instant as m, assertSeeProject as n, cleanColor as o, inList as p, assertWrite as r, cleanPriority as s, assertAdmin as t, db as u, logActivity as v, notify as w, mapFile as x, mapChannel as y };
