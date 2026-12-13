import { db, loadMember, requireActive, str, num, type Row } from "./kit.server";

/**
 * Personal profile. Every function takes the verified `userId` from the
 * session and never a client-supplied id, so a person can only ever read or
 * change their own record.
 */
const AVATAR_RE = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;
const MAX_AVATAR_CHARS = 150_000;

export type MyProfile = {
  userId: string;
  name: string;
  email: string;
  role: string;
  status: string;
  jobTitle: string;
  department: string;
  phone: string;
  location: string;
  timezone: string;
  bio: string;
  avatarUrl: string | null;
  notifyTasks: boolean;
  notifyMentions: boolean;
  notifyFiles: boolean;
  joinedAt: string;
  lastActiveAt: string | null;
  stats: { open: number; completed: number; overdue: number; minutesThisMonth: number };
  activity: { id: string; action: string; detail: string; at: string }[];
};

export async function getMyProfile(userId: string): Promise<MyProfile> {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const rows = await sql<Row>`select phone, location, timezone, bio, avatar_url, created_at from members where user_id = ${userId}`;
  const extra = rows[0] ?? {};
  const tasks = await sql<Row>`
    select
      count(*) filter (where status <> 'completed')::int as open,
      count(*) filter (where status = 'completed')::int as completed,
      count(*) filter (where status <> 'completed' and due_date is not null and due_date < current_date)::int as overdue
    from tasks where assignee_id = ${userId} and parent_id is null
  `;
  const time = await sql<Row>`
    select coalesce(sum(minutes), 0)::int as minutes from time_entries
    where user_id = ${userId} and started_at >= date_trunc('month', now())
  `;
  const activity = await sql<Row>`
    select id, action, detail, created_at from activity where user_id = ${userId} order by created_at desc limit 8
  `;
  return {
    userId,
    name: member.name,
    email: member.email,
    role: member.role,
    status: member.status,
    jobTitle: member.jobTitle,
    department: member.department,
    phone: str(extra, "phone"),
    location: str(extra, "location"),
    timezone: str(extra, "timezone"),
    bio: str(extra, "bio"),
    avatarUrl: str(extra, "avatar_url") || null,
    notifyTasks: member.notifyTasks,
    notifyMentions: member.notifyMentions,
    notifyFiles: member.notifyFiles,
    joinedAt: str(extra, "created_at"),
    lastActiveAt: member.lastActiveAt,
    stats: {
      open: num(tasks[0] ?? {}, "open"),
      completed: num(tasks[0] ?? {}, "completed"),
      overdue: num(tasks[0] ?? {}, "overdue"),
      minutesThisMonth: num(time[0] ?? {}, "minutes"),
    },
    activity: activity.map((r) => ({ id: str(r, "id"), action: str(r, "action"), detail: str(r, "detail"), at: str(r, "created_at") })),
  };
}

export type ProfileInput = {
  name?: string;
  jobTitle?: string;
  department?: string;
  phone?: string;
  location?: string;
  timezone?: string;
  bio?: string;
  /** A small data: image, or null to remove the picture. Omit to leave it unchanged. */
  avatarUrl?: string | null;
  notifyTasks?: boolean;
  notifyMentions?: boolean;
  notifyFiles?: boolean;
};

const stripControls = (v: string) => Array.from(v, (ch) => (ch.charCodeAt(0) < 32 || ch.charCodeAt(0) === 127 ? " " : ch)).join("");
const clean = (v: string | undefined, max: number, fallback: string) => (v === undefined ? fallback : stripControls(v).trim().slice(0, max));

export async function updateMyProfile(userId: string, input: ProfileInput) {
  const sql = await db();
  const member = requireActive(await loadMember(sql, userId));
  const current = (await sql<Row>`select phone, location, timezone, bio, avatar_url from members where user_id = ${userId}`)[0] ?? {};

  const name = clean(input.name, 80, member.name) || member.name;
  const jobTitle = clean(input.jobTitle, 80, member.jobTitle);
  const department = clean(input.department, 80, member.department) || "General";
  const phone = clean(input.phone, 32, str(current, "phone"));
  if (phone && !/^[+\d][\d\s().-]{4,}$/.test(phone)) throw new Error("Enter a valid phone number.");
  const location = clean(input.location, 80, str(current, "location"));
  const timezone = clean(input.timezone, 64, str(current, "timezone"));
  if (timezone) {
    try {
      new Intl.DateTimeFormat("en", { timeZone: timezone });
    } catch {
      throw new Error("Choose a valid time zone.");
    }
  }
  const bio = (input.bio === undefined ? str(current, "bio") : input.bio.replace(/\r\n/g, "\n").trim()).slice(0, 400);

  let avatar: string | null = str(current, "avatar_url") || null;
  if (input.avatarUrl === null) avatar = null;
  else if (typeof input.avatarUrl === "string") {
    if (input.avatarUrl.length > MAX_AVATAR_CHARS || !AVATAR_RE.test(input.avatarUrl)) throw new Error("Use a PNG, JPEG or WebP picture under 100 KB.");
    avatar = input.avatarUrl;
  }

  await sql`
    update members set
      name = ${name}, job_title = ${jobTitle}, department = ${department},
      phone = ${phone}, location = ${location}, timezone = ${timezone}, bio = ${bio}, avatar_url = ${avatar},
      notify_tasks = ${input.notifyTasks ?? member.notifyTasks},
      notify_mentions = ${input.notifyMentions ?? member.notifyMentions},
      notify_files = ${input.notifyFiles ?? member.notifyFiles},
      updated_at = now()
    where user_id = ${userId}
  `;
  return getMyProfile(userId);
}

/** Picture only, for the sidebar. */
export async function getMyAvatar(userId: string): Promise<string | null> {
  const sql = await db();
  const rows = await sql<Row>`select avatar_url from members where user_id = ${userId}`;
  return rows[0] ? str(rows[0], "avatar_url") || null : null;
}

/**
 * Sets the picture from a public GitHub avatar. Only github.com/<name>.png is
 * fetched (it redirects to avatars.githubusercontent.com), the result must be
 * a small PNG/JPEG/WebP, and it is stored the same way as an uploaded picture.
 */
export async function setGithubPhoto(userId: string, username: string) {
  const sql = await db();
  requireActive(await loadMember(sql, userId));
  const name = username.trim().replace(/^@/, "");
  if (!/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(name)) throw new Error("Enter a valid GitHub username.");
  const res = await fetch(`https://github.com/${name}.png?size=160`, { redirect: "follow", headers: { Accept: "image/*" } });
  if (!res.ok) throw new Error("GitHub has no picture for that username.");
  const host = new URL(res.url).hostname;
  if (host !== "github.com" && !host.endsWith(".githubusercontent.com")) throw new Error("GitHub returned an unexpected address.");
  const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
  if (!["image/png", "image/jpeg", "image/webp"].includes(type)) throw new Error("GitHub returned an unsupported image.");
  const bytes = Buffer.from(await res.arrayBuffer());
  if (bytes.length > 100_000) throw new Error("That GitHub picture is too large.");
  return updateMyProfile(userId, { avatarUrl: `data:${type};base64,${bytes.toString("base64")}` });
}
