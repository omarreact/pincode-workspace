import { r as __exportAll } from "../_runtime.mjs";
import { t as __exportAll$1 } from "./rolldown-runtime-D7D4PA-g.mjs";
//#region node_modules/.nitro/vite/services/ssr/assets/pure-CVtbND6U.js
var pure_CVtbND6U_exports = /* @__PURE__ */ __exportAll({
	_: () => pure_exports,
	a: () => addDays,
	c: () => canPostAnnouncement,
	d: () => isAdmin,
	f: () => isRole,
	g: () => projectCode,
	h: () => previewKind,
	i: () => TASK_STATUSES,
	l: () => canWrite,
	m: () => parseMentions,
	n: () => PRIORITIES,
	o: () => assertAllowedFile,
	p: () => likePattern,
	r: () => PROJECT_STATUSES,
	s: () => canManageProjects,
	t: () => DOC_CATEGORIES,
	u: () => downloadMime,
	v: () => recurDays,
	y: () => uid
});
var pure_exports = /* @__PURE__ */ __exportAll$1({
	DOC_CATEGORIES: () => DOC_CATEGORIES,
	FILE_EXT: () => FILE_EXT,
	MAX_FILE_BYTES: () => MAX_FILE_BYTES,
	PRIORITIES: () => PRIORITIES,
	PROJECT_STATUSES: () => PROJECT_STATUSES,
	ROLES: () => ROLES,
	TASK_STATUSES: () => TASK_STATUSES,
	addDays: () => addDays,
	assertAllowedFile: () => assertAllowedFile,
	canManageProjects: () => canManageProjects,
	canPostAnnouncement: () => canPostAnnouncement,
	canWrite: () => canWrite,
	downloadMime: () => downloadMime,
	fileExtension: () => fileExtension,
	isAdmin: () => isAdmin,
	isRole: () => isRole,
	likePattern: () => likePattern,
	parseMentions: () => parseMentions,
	previewKind: () => previewKind,
	projectCode: () => projectCode,
	recurDays: () => recurDays,
	sanitizeFileName: () => sanitizeFileName,
	uid: () => uid
});
var ROLES = [
	"super_admin",
	"admin",
	"project_manager",
	"developer",
	"designer",
	"viewer"
];
var PROJECT_STATUSES = [
	"planning",
	"active",
	"on_hold",
	"in_review",
	"completed",
	"archived"
];
var TASK_STATUSES = [
	"backlog",
	"todo",
	"in_progress",
	"in_review",
	"testing",
	"blocked",
	"completed"
];
var PRIORITIES = [
	"critical",
	"high",
	"medium",
	"low"
];
var DOC_CATEGORIES = [
	"documentation",
	"technical",
	"meeting",
	"sop",
	"decision"
];
var FILE_EXT = /* @__PURE__ */ new Set([
	"zip",
	"rar",
	"pdf",
	"doc",
	"docx",
	"xls",
	"xlsx",
	"ppt",
	"pptx",
	"jpg",
	"jpeg",
	"png",
	"gif",
	"webp",
	"svg",
	"mp4",
	"apk",
	"exe",
	"txt",
	"md",
	"json",
	"csv",
	"ts",
	"tsx",
	"js",
	"jsx",
	"css",
	"html",
	"xml",
	"sql",
	"py",
	"java",
	"go",
	"php",
	"c",
	"h",
	"cpp",
	"hpp",
	"cs",
	"rs",
	"vue",
	"kt",
	"swift",
	"rb",
	"yml",
	"yaml"
]);
function isRole(value) {
	return ROLES.includes(value);
}
function isAdmin(role) {
	return role === "super_admin" || role === "admin";
}
function canWrite(role) {
	return role !== "viewer";
}
function canManageProjects(role) {
	return isAdmin(role) || role === "project_manager";
}
function canPostAnnouncement(role) {
	return isAdmin(role) || role === "project_manager";
}
function sanitizeFileName(name) {
	const cleaned = (name.replace(/\\/g, "/").split("/").pop() ?? "file").replace(/[^\p{L}\p{N}.\- ()+]/gu, "_").replace(/^\.+/, "").slice(0, 160);
	if (!cleaned || cleaned === "." || cleaned === "..") return "file";
	return cleaned;
}
function fileExtension(name) {
	const parts = sanitizeFileName(name).toLowerCase().split(".");
	if (parts.length < 2) return "";
	return parts[parts.length - 1] ?? "";
}
function assertAllowedFile(name) {
	const safe = sanitizeFileName(name);
	const ext = fileExtension(safe);
	if (!ext || !FILE_EXT.has(ext)) throw new Error("This file type is not allowed.");
	if (safe.toLowerCase() === ".env" || safe.toLowerCase().includes(".env.")) throw new Error("Environment files cannot be uploaded.");
	return safe;
}
function previewKind(name, mime) {
	const ext = fileExtension(name);
	if ([
		"png",
		"jpg",
		"jpeg",
		"gif",
		"webp"
	].includes(ext) && !mime.includes("svg")) return "image";
	if (ext === "pdf") return "pdf";
	if ([
		"txt",
		"md",
		"json",
		"csv",
		"css",
		"sql",
		"xml",
		"yml",
		"yaml"
	].includes(ext)) return "text";
	return "none";
}
function downloadMime(name, mime) {
	if (previewKind(name, mime) === "none") return "application/octet-stream";
	return mime || "application/octet-stream";
}
function parseMentions(body) {
	const found = /* @__PURE__ */ new Set();
	const re = /@([^\s@]{2,40})/g;
	let match;
	while (match = re.exec(body)) found.add(match[1].toLowerCase());
	return [...found];
}
function addDays(isoDate, days) {
	const [y, m, d] = isoDate.split("-").map(Number);
	const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
	dt.setUTCDate(dt.getUTCDate() + days);
	return dt.toISOString().slice(0, 10);
}
function recurDays(recur) {
	if (recur === "daily") return 1;
	if (recur === "weekly") return 7;
	if (recur === "monthly") return 30;
	return null;
}
function likePattern(q) {
	return `%${q.replace(/[%_\\]/g, "").slice(0, 80)}%`;
}
function uid(prefix) {
	return `${prefix}_${[...crypto.getRandomValues(/* @__PURE__ */ new Uint8Array(9))].map((b) => b.toString(16).padStart(2, "0")).join("")}`;
}
function projectCode(name) {
	return `${name.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 6) || "PRJ"}-${Math.floor(100 + Math.random() * 900)}`;
}
//#endregion
export { pure_CVtbND6U_exports as _, addDays as a, canPostAnnouncement as c, isAdmin as d, isRole as f, projectCode as g, previewKind as h, TASK_STATUSES as i, canWrite as l, parseMentions as m, PRIORITIES as n, assertAllowedFile as o, likePattern as p, PROJECT_STATUSES as r, canManageProjects as s, DOC_CATEGORIES as t, downloadMime as u, recurDays as v, uid as y };
