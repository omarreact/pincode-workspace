import { sendMail, mailConfigured } from "@/lib/auth/mail.server";
import { buildIdCard, buildJoiningLetter, memberCode, ROLE_LABEL, welcomeEmail, type WelcomeData } from "./welcome-design.server";
import { db, loadMember, num, str, type Row } from "./kit.server";

/**
 * Welcome package for a new member: a joining letter and a staff ID card, both
 * PDFs generated on the server from the member's own record. They are emailed
 * once when the account becomes active, and can be downloaded again from the
 * Profile page. Nothing here is readable by anyone but the member themselves.
 */
async function loadWelcomeData(userId: string): Promise<WelcomeData> {
  const sql = await db();
  const rows = await sql<Row>`select * from members where user_id = ${userId} limit 1`;
  const row = rows[0];
  if (!row) throw new Error("Member not found.");
  const settings = await sql<Row>`select name from workspace_settings where id = 1`;
  const avatar = str(row, "avatar_url");
  return {
    userId,
    name: str(row, "name"),
    email: str(row, "email"),
    role: str(row, "role"),
    jobTitle: str(row, "job_title"),
    department: str(row, "department") || "General",
    memberNo: num(row, "member_no") || 1,
    joinedAt: new Date(str(row, "created_at") || Date.now()),
    avatar: /^data:image\/(png|jpeg);base64,/.test(avatar) ? avatar : null,
    company: str(settings[0] ?? {}, "name") || "PINCODE IT",
  };
}

export async function myWelcomeDocs(userId: string) {
  const sql = await db();
  const member = await loadMember(sql, userId);
  if (!member || member.status !== "active") throw new Error("Your account must be active to get these documents.");
  const data = await loadWelcomeData(userId);
  const [letter, card] = await Promise.all([buildJoiningLetter(data), buildIdCard(data)]);
  const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");
  return { letter: b64(letter), card: b64(card), code: memberCode(data.memberNo, data.joinedAt) };
}

/** Data for the on-screen welcome page (no PDFs): the member's own card details. */
export async function myWelcomeCard(userId: string) {
  const sql = await db();
  const member = await loadMember(sql, userId);
  if (!member || member.status !== "active") throw new Error("Your account must be active to open the welcome page.");
  const d = await loadWelcomeData(userId);
  return {
    userId: d.userId,
    name: d.name,
    email: d.email,
    title: d.jobTitle || ROLE_LABEL[d.role] || "Team Member",
    department: d.department,
    role: (ROLE_LABEL[d.role] ?? d.role).toUpperCase(),
    code: memberCode(d.memberNo, d.joinedAt),
    avatar: d.avatar,
  };
}

/** Send the welcome email once. Never throws: a mail problem must not block sign-in or approval. */
export async function sendWelcomeOnce(userId: string, force = false): Promise<boolean> {
  try {
    if (!mailConfigured()) return false;
    const sql = await db();
    const rows = await sql<Row>`select welcome_sent_at, status from members where user_id = ${userId}`;
    const row = rows[0];
    if (!row || str(row, "status") !== "active") return false;
    if (str(row, "welcome_sent_at") && !force) return false;
    const data = await loadWelcomeData(userId);
    const [letter, card] = await Promise.all([buildJoiningLetter(data), buildIdCard(data)]);
    const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");
    await sendMail(data.email, {
      ...welcomeEmail(data),
      attachments: [
        { filename: "Joining letter.pdf", content: b64(letter) },
        { filename: "Staff ID card.pdf", content: b64(card) },
      ],
    });
    await sql`update members set welcome_sent_at = now() where user_id = ${userId}`;
    return true;
  } catch (error) {
    console.error("[welcome] email not sent:", error instanceof Error ? error.message : error);
    return false;
  }
}

const IMAGE_HOSTS = [/(^|\.)githubusercontent\.com$/, /^github\.com$/, /^lh\d\.googleusercontent\.com$/, /^pbs\.twimg\.com$/];

/** Fill an empty profile picture from the photo the sign-in provider already gave us. Best effort. */
export async function autofillFromLogin(userId: string): Promise<void> {
  try {
    const sql = await db();
    const rows = await sql<Row>`
      select u.image as image, m.avatar_url as avatar from "user" u join members m on m.user_id = u.id where u.id = ${userId}
    `;
    const row = rows[0];
    if (!row || str(row, "avatar") || !str(row, "image")) return;
    const url = new URL(str(row, "image"));
    if (url.protocol !== "https:" || !IMAGE_HOSTS.some((re) => re.test(url.hostname))) return;
    const res = await fetch(url, { redirect: "follow", headers: { Accept: "image/*" }, signal: AbortSignal.timeout(5000) });
    if (!res.ok || !IMAGE_HOSTS.some((re) => re.test(new URL(res.url).hostname))) return;
    const type = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    if (!["image/png", "image/jpeg", "image/webp"].includes(type)) return;
    const bytes = Buffer.from(await res.arrayBuffer());
    if (bytes.length > 100_000) return;
    await sql`update members set avatar_url = ${`data:${type};base64,${bytes.toString("base64")}`} where user_id = ${userId} and avatar_url is null`;
  } catch {
    /* optional nicety */
  }
}

/** Run once a member is active: fill the profile from the login, then send the welcome package. */
export async function onMemberActivated(userId: string): Promise<void> {
  await autofillFromLogin(userId);
  await (await import("./official-email.server")).provisionOfficialEmail(userId);
  await sendWelcomeOnce(userId);
}

/** Admin-only: the member's own welcome package rendered for the Branding page (ID card, letter, email). */
export async function brandingPreview(userId: string) {
  const sql = await db();
  const me = await loadMember(sql, userId);
  if (!me || me.status !== "active" || !(me.role === "super_admin" || me.role === "admin")) {
    throw new Error("Only administrators can open the Branding page.");
  }
  const data = await loadWelcomeData(userId);
  const [letter, card] = await Promise.all([buildJoiningLetter(data), buildIdCard(data)]);
  const b64 = (u: Uint8Array) => Buffer.from(u).toString("base64");
  return { letter: b64(letter), card: b64(card), emailHtml: welcomeEmail(data).html };
}
