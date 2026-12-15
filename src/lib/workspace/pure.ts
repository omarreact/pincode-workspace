export const ROLES = [
  "super_admin",
  "admin",
  "project_manager",
  "developer",
  "designer",
  "viewer",
] as const;

export type Role = (typeof ROLES)[number];

export const PROJECT_STATUSES = [
  "planning",
  "active",
  "on_hold",
  "in_review",
  "completed",
  "archived",
] as const;

export const TASK_STATUSES = [
  "backlog",
  "todo",
  "in_progress",
  "in_review",
  "testing",
  "blocked",
  "completed",
] as const;

export const PRIORITIES = ["critical", "high", "medium", "low"] as const;

export const DOC_CATEGORIES = [
  "documentation",
  "technical",
  "meeting",
  "sop",
  "decision",
] as const;

export const FILE_EXT = new Set([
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
  "yaml",
  // Archives
  "7z",
  "tar",
  "gz",
  "tgz",
  // Pictures and design files
  "avif",
  "bmp",
  "ico",
  "heic",
  "heif",
  "tif",
  "tiff",
  "psd",
  "ai",
  "eps",
  "fig",
  "sketch",
  "xd",
  // Audio and video (voice notes record as webm, ogg or m4a)
  "mp3",
  "wav",
  "m4a",
  "aac",
  "ogg",
  "oga",
  "opus",
  "flac",
  "webm",
  "mov",
  "m4v",
  "mkv",
  "avi",
  "3gp",
  // Documents and notes
  "rtf",
  "odt",
  "ods",
  "odp",
  "epub",
  "log",
  "ini",
  "toml",
  "srt",
  "vtt",
  "ics",
  "vcf",
  // Fonts
  "ttf",
  "otf",
  "woff",
  "woff2",
]);

/** Office filesystem starting limit. Hosted database blobs are capped separately in deploy-policy. */
export const MAX_FILE_BYTES = 500 * 1024 * 1024;

export function isRole(value: string): value is Role {
  return (ROLES as readonly string[]).includes(value);
}

export function isAdmin(role: string): boolean {
  return role === "super_admin" || role === "admin";
}

export function canWrite(role: string): boolean {
  return role !== "viewer";
}

export function canManageProjects(role: string): boolean {
  return isAdmin(role) || role === "project_manager";
}

export function canPostAnnouncement(role: string): boolean {
  return isAdmin(role) || role === "project_manager";
}

export function sanitizeFileName(name: string): string {
  const base = name.replace(/\\/g, "/").split("/").pop() ?? "file";
  const cleaned = base.replace(/[^\p{L}\p{N}.\- ()+]/gu, "_").replace(/^\.+/, "").slice(0, 160);
  if (!cleaned || cleaned === "." || cleaned === "..") return "file";
  return cleaned;
}

export function fileExtension(name: string): string {
  const clean = sanitizeFileName(name);
  const parts = clean.toLowerCase().split(".");
  if (parts.length < 2) return "";
  return parts[parts.length - 1] ?? "";
}

export function assertAllowedFile(name: string): string {
  const safe = sanitizeFileName(name);
  const ext = fileExtension(safe);
  if (!ext || !FILE_EXT.has(ext)) {
    throw new Error("This file type is not allowed.");
  }
  if (safe.toLowerCase() === ".env" || safe.toLowerCase().includes(".env.")) {
    throw new Error("Environment files cannot be uploaded.");
  }
  return safe;
}

export function previewKind(name: string, mime: string): "image" | "pdf" | "text" | "audio" | "video" | "none" {
  const ext = fileExtension(name);
  if (["png", "jpg", "jpeg", "gif", "webp", "avif", "bmp"].includes(ext) && !mime.includes("svg")) return "image";
  if (["mp3", "wav", "m4a", "aac", "ogg", "oga", "opus", "flac"].includes(ext) || (ext === "webm" && mime.startsWith("audio/"))) return "audio";
  if (["mp4", "webm", "mov", "m4v"].includes(ext)) return "video";
  if (ext === "pdf") return "pdf";
  if (["txt", "md", "json", "csv", "css", "sql", "xml", "yml", "yaml", "log", "srt", "vtt"].includes(ext)) return "text";
  return "none";
}

export function downloadMime(name: string, mime: string): string {
  const kind = previewKind(name, mime);
  if (kind === "none") return "application/octet-stream";
  return mime || "application/octet-stream";
}

export function parseMentions(body: string): string[] {
  const found = new Set<string>();
  const re = /@([^\s@]{2,40})/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(body))) {
    found.add(match[1].toLowerCase());
  }
  return [...found];
}

export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, (m ?? 1) - 1, d ?? 1));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

export function recurDays(recur: string): number | null {
  if (recur === "daily") return 1;
  if (recur === "weekly") return 7;
  if (recur === "monthly") return 30;
  return null;
}

export function likePattern(q: string): string {
  return `%${q.replace(/[%_\\]/g, "").slice(0, 80)}%`;
}

export function uid(prefix: string): string {
  const bytes = crypto.getRandomValues(new Uint8Array(9));
  const hex = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}_${hex}`;
}

export function projectCode(name: string): string {
  const base = name.toUpperCase().replace(/[^A-Z0-9]+/g, "").slice(0, 6) || "PRJ";
  const n = Math.floor(100 + Math.random() * 900);
  return `${base}-${n}`;
}

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).slice(0, 2);
  const letters = parts.map((p) => p.charAt(0).toUpperCase()).join("");
  return letters || "•";
}

export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Administrator",
  project_manager: "Project Manager",
  developer: "Developer",
  designer: "Designer",
  viewer: "Viewer",
};

export const STATUS_LABEL: Record<string, string> = {
  planning: "Planning",
  active: "Active",
  on_hold: "On Hold",
  in_review: "In Review",
  completed: "Completed",
  archived: "Archived",
  backlog: "Backlog",
  todo: "To do",
  in_progress: "In Progress",
  testing: "Testing",
  blocked: "Blocked",
  open: "Open",
};

export const PRIORITY_LABEL: Record<string, string> = {
  critical: "Critical",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const CATEGORY_LABEL: Record<string, string> = {
  documentation: "Documentation",
  technical: "Technical notes",
  meeting: "Meeting notes",
  sop: "SOP",
  decision: "Decision record",
};
