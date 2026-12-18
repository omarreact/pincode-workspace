import { createHash, randomBytes } from "node:crypto";
import { uid } from "@/lib/workspace/pure";
import { assertWrite, db, instant, loadMember, logActivity, requireActive, str, type Row } from "./kit.server";

/**
 * Access tokens and the JSON API for the external dashboard (plain HTML/JS on cPanel).
 *
 * Why a token and not the session cookie: the website deliberately refuses scripted requests that come from
 * another site or sibling sub-domain (see `lib/auth/isolation.server.ts`), so the external page cannot ride the cookie.
 * A token is sent only by the page the member pasted it into, can be read-only or read and write, expires and can be
 * revoked. Every call runs the same permission checks as the website (`work.server` / `people.server`).
 */

export type DashScope = "read" | "write";

const PREFIX = "pcd_";
const MAX_ACTIVE = 5;
const DEFAULT_DAYS = 30;
const MAX_DAYS = 90;
const MAX_BODY = 64 * 1024;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** The shared task and permission code throws plain messages; this turns the known ones into proper HTTP statuses. */
function statusFor(message: string) {
  if (message === "Unauthorized") return 401;
  if (/not found/i.test(message)) return 404;
  if (/read-only|do not have access|cannot|can only|administrator|suspended|finish workspace setup/i.test(message)) return 403;
  return 400;
}

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
  }
}

// ---------- token management (signed-in members, called from Settings) ----------

export async function createDashToken(userId: string, input: { name?: string; scope?: string; days?: number }) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const scope: DashScope = input.scope === "write" ? "write" : "read";
  if (scope === "write") assertWrite(member);
  const days = Math.min(MAX_DAYS, Math.max(1, Math.floor(Number(input.days) || DEFAULT_DAYS)));
  const name = (input.name ?? "").trim().slice(0, 60) || "Dashboard";
  const active = await sql<Row>`
    select count(*)::int as n from dashboard_tokens
    where user_id = ${userId} and revoked_at is null and expires_at > now()`;
  if (Number(active[0]?.n ?? 0) >= MAX_ACTIVE) throw new Error(`You already have ${MAX_ACTIVE} active tokens. Revoke one first.`);
  const token = PREFIX + randomBytes(32).toString("base64url");
  const id = uid("dtk");
  const rows = await sql<Row>`
    insert into dashboard_tokens (id, user_id, name, token_hash, scope, expires_at)
    values (${id}, ${userId}, ${name}, ${hashToken(token)}, ${scope}, now() + make_interval(days => ${days}::int))
    returning expires_at`;
  await logActivity(sql, userId, "dash_token.create", "dashboard_token", id, `Created a ${scope} dashboard token "${name}" for ${days} days`);
  // The token is returned once and never stored in clear text.
  return { id, token, name, scope, expiresAt: instant(rows[0]?.expires_at) };
}

export async function listDashTokens(userId: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    select id, name, scope, created_at, expires_at, last_used_at, revoked_at
    from dashboard_tokens where user_id = ${userId} order by created_at desc limit 20`;
  return rows.map((row) => ({
    id: str(row, "id"),
    name: str(row, "name"),
    scope: str(row, "scope") as DashScope,
    createdAt: instant(row.created_at),
    expiresAt: instant(row.expires_at),
    lastUsedAt: row.last_used_at ? instant(row.last_used_at) : null,
    revokedAt: row.revoked_at ? instant(row.revoked_at) : null,
  }));
}

export async function revokeDashToken(userId: string, id: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`
    update dashboard_tokens set revoked_at = now()
    where id = ${id} and user_id = ${userId} and revoked_at is null
    returning id, name`;
  if (!rows[0]) throw new Error("Token not found.");
  await logActivity(sql, userId, "dash_token.revoke", "dashboard_token", id, `Revoked dashboard token "${str(rows[0], "name")}"`);
  return { ok: true };
}

// ---------- the JSON API ----------

/** Check a dashboard token from the Authorization header. Also used by the SQL export (`sql-export.server.ts`). */
export async function authenticate(request: Request, need: DashScope) {
  const match = /^Bearer\s+(pcd_[A-Za-z0-9_-]{20,100})$/.exec((request.headers.get("authorization") ?? "").trim());
  if (!match) throw new HttpError(401, "Unauthorized");
  const sql = await db();
  const rows = await sql<Row>`
    select id, user_id, scope from dashboard_tokens
    where token_hash = ${hashToken(match[1])} and revoked_at is null and expires_at > now()`;
  const row = rows[0];
  if (!row) throw new HttpError(401, "Unauthorized");
  const scope = str(row, "scope") as DashScope;
  if (need === "write" && scope !== "write") throw new HttpError(403, "This token is read-only.");
  await sql`
    update dashboard_tokens set last_used_at = now()
    where id = ${str(row, "id")} and (last_used_at is null or last_used_at < now() - interval '1 minute')`;
  return { userId: str(row, "user_id"), scope };
}

/** Origins allowed to call the API from a browser. Never a wildcard. */
function allowedOrigins(): string[] {
  return (process.env.DASH_ALLOWED_ORIGINS ?? "https://dash.pincodeit.com")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter((s) => /^https:\/\/[a-z0-9.-]+(:\d+)?$/i.test(s));
}

function corsHeaders(request: Request): Record<string, string> {
  const headers: Record<string, string> = { vary: "Origin", "cache-control": "no-store" };
  const origin = request.headers.get("origin");
  if (origin && allowedOrigins().includes(origin)) {
    headers["access-control-allow-origin"] = origin;
    headers["access-control-allow-headers"] = "authorization, content-type";
    headers["access-control-allow-methods"] = "GET, POST, OPTIONS";
    headers["access-control-max-age"] = "600";
  }
  return headers;
}

const text = (v: unknown, max: number) => (typeof v === "string" ? v.slice(0, max) : undefined);
const nullableText = (v: unknown, max: number) => (v === null ? null : text(v, max));
const whole = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? Math.max(0, Math.floor(v)) : undefined);

async function readJson(request: Request): Promise<Record<string, unknown>> {
  const raw = await request.text();
  if (raw.length > MAX_BODY) throw new HttpError(413, "Request is too large.");
  try {
    const body = JSON.parse(raw) as unknown;
    return body && typeof body === "object" && !Array.isArray(body) ? (body as Record<string, unknown>) : {};
  } catch {
    throw new HttpError(400, "Send a JSON body.");
  }
}

function drop<T extends Record<string, unknown>>(value: T): T {
  for (const key of Object.keys(value)) if (value[key] === undefined) delete value[key];
  return value;
}

export async function dashApi(request: Request, rest: string): Promise<Response> {
  const cors = corsHeaders(request);
  const reply = (body: unknown, status = 200) => Response.json(body, { status, headers: cors });
  if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
  try {
    const parts = rest.split("/").filter(Boolean).map((p) => decodeURIComponent(p));
    const q = new URL(request.url).searchParams;
    const opt = (key: string) => q.get(key) || undefined;
    const isGet = request.method === "GET";
    const isPost = request.method === "POST";
    const [a, b, c] = parts;

    if (isGet && a === "me" && parts.length === 1) {
      const { userId, scope } = await authenticate(request, "read");
      const sql = await db();
      const member = requireActive(await loadMember(sql, userId));
      return reply({ userId, name: member.name, role: member.role, scope, canWrite: scope === "write" && member.role !== "viewer" });
    }
    if (isGet && a === "dashboard" && parts.length === 1) {
      const { userId } = await authenticate(request, "read");
      const people = await import("./people.server");
      const full = await people.dashboard(userId, { projectId: opt("projectId"), memberId: opt("memberId"), status: opt("status"), from: opt("from"), to: opt("to") });
      // Only what the external page shows. Chat messages, files, GitHub data and the activity feed stay in the website.
      const { stats, trend, tasksByStatus, projectsByStatus, projects, mine, upcoming, overdue, workload } = full as Record<string, unknown>;
      return reply({ stats, trend, tasksByStatus, projectsByStatus, projects, mine, upcoming, overdue, workload });
    }
    if (isGet && a === "projects" && parts.length === 1) {
      const { userId } = await authenticate(request, "read");
      return reply(await (await import("./work.server")).listProjects(userId, opt("status")));
    }
    if (isGet && a === "members" && parts.length === 1) {
      const { userId } = await authenticate(request, "read");
      const members = await (await import("./people.server")).listMembers(userId);
      // No email addresses or notification settings on the external page.
      return reply(members.map((m) => ({ userId: m.userId, name: m.name, jobTitle: m.jobTitle, department: m.department, role: m.role, status: m.status, avatarColor: m.avatarColor })));
    }
    if (a === "tasks") {
      const work = await import("./work.server");
      if (isGet && parts.length === 1) {
        const { userId } = await authenticate(request, "read");
        return reply(await work.listTasks(userId, { projectId: opt("projectId"), assigneeId: opt("assigneeId"), status: opt("status"), priority: opt("priority"), q: opt("q"), mine: q.get("mine") === "1" }));
      }
      if (isGet && parts.length === 2) {
        const { userId } = await authenticate(request, "read");
        return reply(await work.getTask(userId, b));
      }
      if (isPost && parts.length === 1) {
        const { userId } = await authenticate(request, "write");
        const body = await readJson(request);
        const projectId = text(body.projectId, 80);
        const title = text(body.title, 200)?.trim();
        if (!projectId || !title) throw new HttpError(400, "A project and a title are required.");
        const task = await work.createTask(userId, drop({
          projectId, title,
          description: text(body.description, 20000),
          status: text(body.status, 30),
          priority: text(body.priority, 30),
          assigneeId: text(body.assigneeId, 80) || undefined,
          startDate: text(body.startDate, 30),
          dueDate: text(body.dueDate, 30),
          estimateMinutes: whole(body.estimateMinutes),
          tags: text(body.tags, 200),
        }));
        return reply(task, 201);
      }
      if (isPost && parts.length === 2) {
        const { userId } = await authenticate(request, "write");
        const body = await readJson(request);
        const task = await work.updateTask(userId, drop({
          id: b,
          title: text(body.title, 200),
          description: text(body.description, 20000),
          status: text(body.status, 30),
          priority: text(body.priority, 30),
          assigneeId: nullableText(body.assigneeId, 80),
          startDate: nullableText(body.startDate, 30),
          dueDate: nullableText(body.dueDate, 30),
          estimateMinutes: whole(body.estimateMinutes),
          tags: text(body.tags, 200),
        }));
        return reply(task ?? { ok: true });
      }
      if (isPost && parts.length === 3 && c === "comments") {
        const { userId } = await authenticate(request, "write");
        const body = await readJson(request);
        const message = text(body.body, 4000)?.trim();
        if (!message) throw new HttpError(400, "Write a comment first.");
        return reply(await work.addComment(userId, { taskId: b, body: message }), 201);
      }
    }
    if (!parts.length || !["me", "dashboard", "projects", "members", "tasks"].includes(a)) throw new HttpError(404, "Not found.");
    throw new HttpError(405, "Method not allowed.");
  } catch (error) {
    if (error instanceof HttpError) return reply({ error: error.message }, error.status);
    // Database failures carry a string `code`; their text can name tables and columns, so it is never sent out.
    if (error && typeof error === "object" && typeof (error as { code?: unknown }).code === "string") {
      const code = (error as { code: string }).code;
      // 23503 = foreign key: the project, task or person named in the request does not exist.
      if (code === "23503") return reply({ error: "A project, task or person you named does not exist." }, 404);
      // Log the error code only: the full error carries the submitted text.
      console.error("[dash-api] database error", code);
      return reply({ error: "Something went wrong. Try again." }, 500);
    }
    const message = error instanceof Error ? error.message : "Request failed.";
    return reply({ error: message }, statusFor(message));
  }
}
