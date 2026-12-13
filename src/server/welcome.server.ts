import QRCode from "qrcode";
import { sendMail, mailConfigured, escapeHtml } from "@/lib/auth/mail.server";
import { db, loadMember, num, str, type Row } from "./kit.server";

/**
 * Welcome package for a new member: a joining letter and a staff ID card, both
 * PDFs generated on the server from the member's own record. They are emailed
 * once when the account becomes active, and can be downloaded again from the
 * Profile page. Nothing here is readable by anyone but the member themselves.
 */
const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  manager: "Manager",
  member: "Team Member",
  viewer: "Viewer",
};

const GREEN: [number, number, number] = [0, 143, 100];
const INK: [number, number, number] = [23, 32, 38];
const MUTED: [number, number, number] = [96, 108, 116];

function siteUrl(): string {
  return (process.env.BETTER_AUTH_URL?.trim() || "https://team.pincodeit.com").replace(/\/$/, "");
}

export type WelcomeData = {
  userId: string;
  name: string;
  email: string;
  role: string;
  jobTitle: string;
  department: string;
  memberNo: number;
  joinedAt: Date;
  avatar: string | null;
  company: string;
};

export function memberCode(no: number, joined: Date): string {
  return `PIN-${String(joined.getUTCFullYear()).slice(2)}-${String(no).padStart(4, "0")}`;
}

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

async function newDoc(opts: import("jspdf").jsPDFOptions) {
  const { jsPDF } = await import("jspdf");
  return new jsPDF(opts);
}

function longDate(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

export async function buildJoiningLetter(data: WelcomeData): Promise<Uint8Array> {
  const doc = await newDoc({ unit: "mm", format: "a4" });
  const code = memberCode(data.memberNo, data.joinedAt);
  const position = data.jobTitle || ROLE_LABEL[data.role] || "Team Member";
  doc.setFillColor(...GREEN);
  doc.rect(0, 0, 210, 6, "F");
  doc.setFont("helvetica", "bold").setFontSize(20).setTextColor(...INK);
  doc.text(data.company.toUpperCase(), 20, 28);
  doc.setFont("helvetica", "normal").setFontSize(10).setTextColor(...MUTED);
  doc.text("Team Workspace", 20, 34);
  doc.text(`Ref: ${code}`, 190, 28, { align: "right" });
  doc.text(longDate(new Date()), 190, 34, { align: "right" });
  doc.setDrawColor(220, 226, 230).line(20, 40, 190, 40);

  doc.setFont("helvetica", "bold").setFontSize(15).setTextColor(...INK);
  doc.text("Welcome and Joining Letter", 20, 56);
  doc.setFont("helvetica", "normal").setFontSize(11).setTextColor(...INK);
  const body = [
    `Dear ${data.name},`,
    "",
    `Welcome to ${data.company}. We are delighted to have you with us, and your account in the Team Workspace is now active.`,
    "",
    `Position: ${position}`,
    `Department: ${data.department}`,
    `Workspace role: ${ROLE_LABEL[data.role] ?? data.role}`,
    `Joined: ${longDate(data.joinedAt)}`,
    `Member ID: ${code}`,
    `Sign-in email: ${data.email}`,
    "",
    "Your workspace is where tasks, projects, files, chat and notes for the team live. A few things to start with:",
    "  1.  Open your Profile and add your photo, phone number and location.",
    "  2.  Turn on two-factor sign-in in Profile > Security if you use a password.",
    "  3.  Read the Help page for a short guide to every part of the workspace.",
    "  4.  Say hello in the General channel.",
    "",
    "Please keep your sign-in details private and never share your password or verification codes with anyone, including us. We will never ask for them.",
    "",
    "Your staff ID card is attached to the same email. We look forward to working with you.",
    "",
    "Warm regards,",
  ];
  let y = 68;
  for (const line of body) {
    const wrapped = doc.splitTextToSize(line, 170) as string[];
    for (const w of wrapped) { doc.text(w, 20, y); y += 6.2; }
    if (!wrapped.length) y += 6.2;
  }
  doc.setFont("helvetica", "bold").text(`${data.company} Management`, 20, y + 2);
  doc.setFont("helvetica", "normal").setFontSize(9).setTextColor(...MUTED);
  doc.text(`This letter was generated for ${data.email} from the workspace record. ${siteUrl().replace("https://", "")}`, 105, 285, { align: "center" });
  return new Uint8Array(doc.output("arraybuffer"));
}

export async function buildIdCard(data: WelcomeData): Promise<Uint8Array> {
  const W = 85.6, H = 54;
  const doc = await newDoc({ unit: "mm", format: [W, H], orientation: "landscape" });
  const code = memberCode(data.memberNo, data.joinedAt);
  const position = data.jobTitle || ROLE_LABEL[data.role] || "Team Member";

  // ---- front
  doc.setFillColor(255, 255, 255).rect(0, 0, W, H, "F");
  doc.setFillColor(...GREEN).rect(0, 0, W, 13, "F");
  doc.setFont("helvetica", "bold").setFontSize(10.5).setTextColor(255, 255, 255);
  doc.text(data.company.toUpperCase(), 5, 7.4);
  doc.setFont("helvetica", "normal").setFontSize(6);
  doc.text("TEAM WORKSPACE  |  STAFF IDENTITY CARD", 5, 10.8);
  const px = 5, py = 17, pw = 22, ph = 27;
  if (data.avatar) {
    const type = data.avatar.startsWith("data:image/png") ? "PNG" : "JPEG";
    try { doc.addImage(data.avatar, type, px, py, pw, ph); } catch { drawInitial(); }
  } else drawInitial();
  function drawInitial() {
    doc.setFillColor(223, 248, 239).rect(px, py, pw, ph, "F");
    doc.setFont("helvetica", "bold").setFontSize(24).setTextColor(0, 108, 76);
    doc.text((data.name.trim().charAt(0) || "?").toUpperCase(), px + pw / 2, py + ph / 2 + 3, { align: "center" });
  }
  doc.setDrawColor(...GREEN).setLineWidth(0.4).rect(px, py, pw, ph);
  const tx = 31;
  doc.setFont("helvetica", "bold").setFontSize(11).setTextColor(...INK);
  (doc.splitTextToSize(data.name, W - tx - 4) as string[]).slice(0, 2).forEach((l, i) => doc.text(l, tx, 22 + i * 5));
  doc.setFont("helvetica", "normal").setFontSize(7.5).setTextColor(...GREEN);
  doc.text(position.slice(0, 34), tx, 33);
  doc.setTextColor(...MUTED).setFontSize(7);
  doc.text(data.department.slice(0, 34), tx, 37.5);
  doc.text(`ID  ${code}`, tx, 42.5);
  doc.text(`Joined  ${longDate(data.joinedAt)}`, tx, 46.5);
  doc.setFillColor(...GREEN).rect(0, H - 4, W, 4, "F");
  doc.setFontSize(5.5).setTextColor(255, 255, 255);
  doc.text(ROLE_LABEL[data.role]?.toUpperCase() ?? data.role.toUpperCase(), 5, H - 1.4);

  // ---- back
  doc.addPage([W, H], "landscape");
  doc.setFillColor(255, 255, 255).rect(0, 0, W, H, "F");
  doc.setFillColor(...GREEN).rect(0, 0, W, 3, "F");
  const qr = await QRCode.toDataURL(`${siteUrl()}/team/${data.userId}`, { margin: 0, width: 240 });
  doc.addImage(qr, "PNG", W - 29, 10, 24, 24);
  doc.setFont("helvetica", "bold").setFontSize(8).setTextColor(...INK);
  doc.text(data.name.slice(0, 30), 5, 12);
  doc.setFont("helvetica", "normal").setFontSize(6.5).setTextColor(...MUTED);
  doc.text(data.email.slice(0, 40), 5, 16.5);
  doc.text(siteUrl().replace("https://", ""), 5, 21);
  doc.setFontSize(5.6);
  const terms = doc.splitTextToSize(`This card identifies the holder as a member of the ${data.company} team workspace. It is not transferable. If found, please return it to ${data.company} or email the address shown above.`, 42) as string[];
  terms.forEach((l, i) => doc.text(l, 5, 28 + i * 3));
  doc.setFontSize(5.2).text("Scan the code to open the member's profile (sign-in required).", W - 5, 38, { align: "right", maxWidth: 30 });
  doc.setFillColor(...GREEN).rect(0, H - 4, W, 4, "F");
  doc.setFontSize(5.5).setTextColor(255, 255, 255).text(code, W / 2, H - 1.4, { align: "center" });
  return new Uint8Array(doc.output("arraybuffer"));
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

export function welcomeEmail(data: WelcomeData): { subject: string; html: string; text: string } {
  const n = escapeHtml(data.name);
  const c = escapeHtml(data.company);
  return {
    subject: `Welcome to ${data.company}: your joining letter and ID card`,
    html: `<p>Hi ${n},</p><p>Welcome to <strong>${c}</strong>. Your Team Workspace account is active.</p><p>Attached you will find your <strong>joining letter</strong> and your <strong>staff ID card</strong> (PDF). You can download them again any time from your Profile page.</p><p><a href="${escapeHtml(siteUrl())}/dashboard">Open the workspace</a></p><p>Warm regards,<br>${c} Management</p>`,
    text: `Hi ${data.name},\n\nWelcome to ${data.company}. Your Team Workspace account is active.\nYour joining letter and staff ID card are attached as PDFs. You can download them again from your Profile page.\n\n${siteUrl()}/dashboard\n\nWarm regards,\n${data.company} Management`,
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
  await sendWelcomeOnce(userId);
}
