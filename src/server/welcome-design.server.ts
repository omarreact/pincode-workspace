import QRCode from "qrcode";
import { escapeHtml } from "@/lib/auth/mail.server";
import { FONT_INTER_600, FONT_INTER_700, FONT_TIGHT_800 } from "./brand-fonts.server";
import { LOGO_PNG } from "./brand-logo.server";

/**
 * Print designs for the welcome package: staff ID card (CR80 with bleed and crop
 * marks), A4 joining letter and the welcome email. Colours and layout follow the
 * PINCODE IT brand package; the logo is the real mark.
 */
export const ROLE_LABEL: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  manager: "Manager",
  member: "Team Member",
  viewer: "Viewer",
};

type RGB = [number, number, number];
const ACCENT: RGB = [15, 163, 107]; // #0FA36B
const FOREST: RGB = [11, 61, 46]; // #0B3D2E
const MINT: RGB = [232, 246, 239]; // #E8F6EF
const INK: RGB = [16, 32, 26]; // #10201A
const MUTED: RGB = [95, 111, 104]; // #5F6F68
const G1: RGB = [0, 232, 148]; // #00E894
const G2: RGB = [0, 213, 163]; // #00D5A3
const G3: RGB = [0, 182, 185]; // #00B6B9

export function siteUrl(): string {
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

function longDate(d: Date): string {
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

type Doc = import("jspdf").jsPDF;
async function newDoc(opts: import("jspdf").jsPDFOptions): Promise<Doc> {
  const { jsPDF } = await import("jspdf");
  return new jsPDF(opts);
}

const lerp = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
function brand(t: number): RGB {
  return t < 0.5 ? lerp(G1, G2, t * 2) : lerp(G2, G3, (t - 0.5) * 2);
}
/** Left-to-right brand gradient, drawn as thin slices. */
function gradientBar(doc: Doc, x: number, y: number, w: number, h: number) {
  const n = 60;
  for (let i = 0; i < n; i++) {
    doc.setFillColor(...brand(i / (n - 1)));
    doc.rect(x + (w * i) / n, y, w / n + 0.05, h, "F");
  }
}
const fill = (d: Doc, c: RGB) => d.setFillColor(c[0], c[1], c[2]);
const text = (d: Doc, c: RGB) => d.setTextColor(c[0], c[1], c[2]);

type Seg = { t: string; b?: boolean };
/** Wrap and draw text made of plain and bold pieces. Returns the y after the last line. */
function rich(doc: Doc, segs: Seg[], x: number, y: number, width: number, size: number, lh: number, color: RGB, boldColor: RGB): number {
  doc.setFontSize(size);
  type W = { w: string; b: boolean; glue: boolean };
  const words: W[] = [];
  let prevEndsSpace = true;
  for (const s of segs) {
    const parts = s.t.split(/\s+/).filter(Boolean);
    parts.forEach((w, i) => words.push({ w, b: Boolean(s.b), glue: i === 0 && !prevEndsSpace && !/^\s/.test(s.t) }));
    prevEndsSpace = /\s$/.test(s.t);
  }
  let cx = x;
  let cy = y;
  for (const word of words) {
    doc.setFont("helvetica", word.b ? "bold" : "normal");
    const ww = doc.getTextWidth(word.w);
    const space = doc.getTextWidth(" ");
    if (word.glue) cx -= space;
    if (cx > x && cx + ww > x + width) { cx = x; cy += lh; }
    text(doc, word.b ? boldColor : color);
    doc.text(word.w, cx, cy);
    cx += ww + space;
  }
  return cy + lh;
}

export async function buildJoiningLetter(data: WelcomeData): Promise<Uint8Array> {
  const doc = await newDoc({ unit: "mm", format: "a4" });
  const code = memberCode(data.memberNo, data.joinedAt);
  const position = data.jobTitle || ROLE_LABEL[data.role] || "Team Member";
  const L = 18, R = 192, W = R - L;

  // Letterhead
  doc.addImage(LOGO_PNG, "PNG", L, 16, 12, 12);
  doc.setFont("helvetica", "bold").setFontSize(16); text(doc, INK);
  doc.text("PINCODE IT", L + 15, 24.2);
  doc.setFont("helvetica", "normal").setFontSize(8.5); text(doc, MUTED);
  doc.text("Ref:", R - doc.getTextWidth(code) - 1 - doc.getTextWidth("Ref:") - 1.2, 21.2);
  doc.setFont("helvetica", "bold"); text(doc, INK); doc.text(code, R, 21.2, { align: "right" });
  doc.setFont("helvetica", "normal"); text(doc, MUTED);
  const dt = longDate(data.joinedAt);
  doc.text("Date:", R - doc.getTextWidth(dt) - 1 - doc.getTextWidth("Date:") - 1.2, 26);
  doc.setFont("helvetica", "bold"); text(doc, INK); doc.text(dt, R, 26, { align: "right" });
  gradientBar(doc, L, 32, W, 0.7);

  // Heading
  doc.setFont("helvetica", "bold").setFontSize(7.5); text(doc, ACCENT);
  doc.text("WELCOME / JOINING LETTER", L, 43, { charSpace: 0.35 });
  doc.setFontSize(22); text(doc, INK);
  doc.text("Welcome", L, 53);
  const wx = L + doc.getTextWidth("Welcome ");
  text(doc, ACCENT); doc.text("aboard,", wx, 53);
  text(doc, INK);
  const nameLines = (doc.splitTextToSize(`${data.name}.`, W) as string[]).slice(0, 2);
  nameLines.forEach((l, i) => doc.text(l, L, 62 + i * 9));
  let y = 62 + (nameLines.length - 1) * 9 + 9;

  // Body
  y = rich(doc, [
    { t: "On behalf of " }, { t: "PINCODE IT", b: true },
    { t: ", we are delighted to officially welcome you as " }, { t: position, b: true },
    { t: " within the " }, { t: data.department, b: true },
    { t: " department. We are proud to have you join our team in Dhaka, Bangladesh, as we continue to build technology that moves business forward." },
  ], L, y, W, 9.5, 4.9, MUTED, INK) + 2;
  y = rich(doc, [
    { t: "At PINCODE IT, we are committed to making complex challenges manageable and rewarding. We believe your experience and insight will contribute significantly to our workspace mission. Below are your official membership details:" },
  ], L, y, W, 9.5, 4.9, MUTED, INK) + 3;

  // Details panel
  const ph = 43;
  fill(doc, MINT); doc.roundedRect(L, y, W, ph, 5, 5, "F");
  const items: [string, string][] = [
    ["POSITION", position], ["DEPARTMENT", data.department],
    ["WORKSPACE ROLE", ROLE_LABEL[data.role] ?? data.role], ["MEMBER ID", code],
    ["JOINED DATE", longDate(data.joinedAt)], ["SIGN-IN EMAIL", data.email],
  ];
  items.forEach(([label, value], i) => {
    const cx = L + 7 + (i % 2) * (W / 2);
    const cy = y + 10 + Math.floor(i / 2) * 12.5;
    doc.setFont("helvetica", "bold").setFontSize(7); text(doc, ACCENT);
    doc.text(label, cx, cy, { charSpace: 0.2 });
    doc.setFont("helvetica", "bold").setFontSize(9); text(doc, INK);
    doc.text((doc.splitTextToSize(value, W / 2 - 10) as string[])[0] ?? "", cx, cy + 4.6);
  });
  y += ph + 7;

  // First steps
  doc.setFont("helvetica", "bold").setFontSize(8); text(doc, ACCENT);
  doc.text("FIRST STEPS", L, y, { charSpace: 0.3 });
  y += 3.5;
  const steps = ["Complete your profile", "Turn on two-factor sign-in", "Read the Help page", "Say hello in the General channel"];
  const cw = (W - 3) / 2;
  steps.forEach((s, i) => {
    const cx = L + (i % 2) * (cw + 3);
    const cy = y + Math.floor(i / 2) * 15;
    doc.setDrawColor(...MINT).setLineWidth(0.3); fill(doc, [255, 255, 255]);
    doc.roundedRect(cx, cy, cw, 12, 4, 4, "FD");
    fill(doc, MINT); doc.circle(cx + 7, cy + 6, 3.2, "F");
    doc.setFont("helvetica", "bold").setFontSize(9); text(doc, ACCENT);
    doc.text(String(i + 1), cx + 7, cy + 7.2, { align: "center" });
    doc.setFontSize(8.5); text(doc, INK);
    doc.text(s, cx + 13, cy + 7);
  });
  y += 30 + 3;

  // Security callout
  fill(doc, MINT); doc.roundedRect(L, y, W, 10, 3, 3, "F");
  fill(doc, ACCENT); doc.rect(L, y, 1.2, 10, "F");
  doc.setFont("helvetica", "bold").setFontSize(8.5); text(doc, ACCENT);
  doc.text("Security:", L + 5, y + 6.1);
  doc.setFont("helvetica", "normal"); text(doc, INK);
  doc.text("Never share passwords or verification codes with anyone.", L + 5 + doc.getTextWidth("Security: ") + 1, y + 6.1);

  // Sign-off and stamp
  const sy = 246;
  doc.setDrawColor(...MINT).setLineWidth(0.4).line(L, sy, L + 48, sy);
  doc.setFont("helvetica", "bold").setFontSize(9.5); text(doc, INK);
  doc.text("PINCODE IT Management", L, sy + 5);
  doc.setFont("helvetica", "normal").setFontSize(8); text(doc, MUTED);
  doc.text("PINCODE IT Team Workspace", L, sy + 9.5);
  const sx = R - 13.5, scy = sy - 4;
  doc.setDrawColor(...ACCENT).setLineWidth(0.4).setLineDashPattern([1.2, 1], 0);
  doc.circle(sx, scy, 13.5, "S");
  doc.setLineDashPattern([], 0);
  doc.setFont("helvetica", "bold").setFontSize(5.5); text(doc, ACCENT);
  doc.text("OFFICIAL STAMP", sx, scy - 4.5, { align: "center" });
  doc.setFontSize(8); text(doc, FOREST); doc.text("PINCODE IT", sx, scy + 0.8, { align: "center" });
  doc.setFontSize(4.6); text(doc, ACCENT); doc.text("DHAKA, BANGLADESH", sx, scy + 5, { align: "center" });

  // Footer
  doc.setDrawColor(...MINT).setLineWidth(0.3).line(L, 276, R, 276);
  doc.setFont("helvetica", "normal").setFontSize(7.5); text(doc, MUTED);
  doc.text("Technology that moves business forward.", L, 281.5);
  doc.setFont("helvetica", "bold"); text(doc, ACCENT);
  doc.textWithLink("www.pincodeit.com", 105, 281.5, { align: "center", url: "https://www.pincodeit.com" });
  doc.setFont("helvetica", "normal"); text(doc, MUTED);
  doc.text("© 2026 PINCODE IT. All rights reserved.", R, 281.5, { align: "right" });
  return new Uint8Array(doc.output("arraybuffer"));
}

function cropMarks(doc: Doc, pw: number, ph: number) {
  doc.setDrawColor(...MUTED).setLineWidth(0.1);
  const m = 3, len = 2;
  for (const [x, y] of [[m, m], [pw - m, m], [m, ph - m], [pw - m, ph - m]] as const) {
    const sx = x < pw / 2 ? -1 : 1, sy = y < ph / 2 ? -1 : 1;
    doc.line(x + sx * 0.6, y, x + sx * (0.6 + len), y);
    doc.line(x, y + sy * 0.6, x, y + sy * (0.6 + len));
  }
}

/** Register the brand fonts on a document (Inter Tight ExtraBold, Inter SemiBold/Bold). */
function registerBrandFonts(doc: Doc) {
  doc.addFileToVFS("InterTight-800.ttf", FONT_TIGHT_800);
  doc.addFont("InterTight-800.ttf", "InterTight", "bold");
  doc.addFileToVFS("Inter-600.ttf", FONT_INTER_600);
  doc.addFont("Inter-600.ttf", "Inter", "normal");
  doc.addFileToVFS("Inter-700.ttf", FONT_INTER_700);
  doc.addFont("Inter-700.ttf", "Inter", "bold");
}

const MINT_A: RGB = [244, 255, 250]; // #F4FFFA
const MINT_B: RGB = [205, 238, 221]; // #CDEEDD
const DEEP: RGB = [11, 42, 32]; // #0B2A20
const CARD_ACCENT: RGB = [11, 143, 98]; // #0B8F62
const CARD_MUTED: RGB = [79, 106, 95]; // #4F6A5F

/** Services-banner background: mint gradient with large concentric circles. */
function cardBackground(doc: Doc, PW: number, PH: number, circles: { cx: number; cy: number; r: number; r2: number }) {
  const n = 80;
  for (let i = 0; i < n; i++) {
    fill(doc, lerp(MINT_A, MINT_B, i / (n - 1)));
    doc.rect((PW * i) / n, 0, PW / n + 0.05, PH, "F");
  }
  const G = (doc as unknown as { GState: new (o: { opacity: number }) => unknown }).GState;
  doc.saveGraphicsState();
  doc.setGState(new G({ opacity: 0.5 }) as never);
  fill(doc, [255, 255, 255]); doc.circle(circles.cx, circles.cy, circles.r, "F");
  doc.restoreGraphicsState();
  doc.setDrawColor(176, 222, 201).setLineWidth(0.14);
  doc.circle(circles.cx, circles.cy, circles.r, "S");
  doc.circle(circles.cx, circles.cy, circles.r2, "S");
}

function pill(doc: Doc, label: string, rx: number, cy: number, bg: RGB, fg: RGB, size: number, h = 4.4, charSpace = 0.3) {
  doc.setFont("Inter", "bold").setFontSize(size);
  const tw = doc.getTextWidth(label) + (label.length - 1) * charSpace;
  const w = tw + 6.4;
  fill(doc, bg); doc.roundedRect(rx - w, cy - h / 2, w, h, h / 2, h / 2, "F");
  text(doc, fg);
  doc.text(label, rx - w + (w - tw) / 2, cy + size * 0.1, { charSpace });
}

export async function buildIdCard(data: WelcomeData): Promise<Uint8Array> {
  // CR80 85.6 x 54 mm card on a page with 3 mm bleed on every side.
  const PW = 91.6, PH = 60, X = 3, Y = 3, W = 85.6, H = 54;
  const doc = await newDoc({ unit: "mm", format: [PW, PH], orientation: "landscape" });
  registerBrandFonts(doc);
  const code = memberCode(data.memberNo, data.joinedAt);
  const position = data.jobTitle || ROLE_LABEL[data.role] || "Team Member";
  const roleLabel = (ROLE_LABEL[data.role] ?? data.role).toUpperCase();
  const right = X + W - 4.5;

  // ---- front
  cardBackground(doc, PW, PH, { cx: X + 73, cy: Y + 19, r: 36.5, r2: 24 });
  doc.addImage(LOGO_PNG, "PNG", X + 4.5, Y + 4, 5.5, 5.5);
  doc.setFont("InterTight", "bold").setFontSize(9.3); text(doc, DEEP);
  doc.text("PINCODE IT", X + 11.5, Y + 7.9);
  fill(doc, [255, 255, 255]);
  const chip = "STAFF ID";
  doc.setFont("Inter", "bold").setFontSize(4.6);
  const ctw = doc.getTextWidth(chip) + (chip.length - 1) * 0.45;
  const cw = ctw + 6;
  doc.roundedRect(right - cw, Y + 4.7, cw, 4, 2, 2, "F");
  text(doc, CARD_ACCENT); doc.text(chip, right - cw + 3, Y + 7.3, { charSpace: 0.45 });

  // photo tile
  const px = X + 4.5, py = Y + 14, pw = 19.6, ph = 24.7;
  fill(doc, [255, 255, 255]); doc.roundedRect(px - 0.75, py - 0.75, pw + 1.5, ph + 1.5, 4.6, 4.6, "F");
  fill(doc, MINT); doc.roundedRect(px, py, pw, ph, 3.9, 3.9, "F");
  let drewPhoto = false;
  if (data.avatar) {
    try {
      const props = doc.getImageProperties(data.avatar);
      const scale = Math.max(pw / props.width, ph / props.height);
      const dw = props.width * scale, dh = props.height * scale;
      doc.saveGraphicsState();
      doc.roundedRect(px, py, pw, ph, 3.9, 3.9, null);
      doc.clip();
      doc.discardPath();
      doc.addImage(data.avatar, props.fileType, px + (pw - dw) / 2, py + (ph - dh) / 2, dw, dh);
      doc.restoreGraphicsState();
      drewPhoto = true;
    } catch { /* fall back to the initial tile */ }
  }
  if (!drewPhoto) {
    doc.setFont("InterTight", "bold").setFontSize(30); text(doc, CARD_ACCENT);
    doc.text((data.name.trim().charAt(0) || "?").toUpperCase(), px + pw / 2, py + ph / 2 + 4, { align: "center" });
  }

  // name: one line, shrunk to fit; two lines only for very long names
  const tx = X + 28.2;
  const avail = X + W - 4.5 - tx;
  doc.setFont("InterTight", "bold");
  let size = 21;
  let lines: string[] = [data.name];
  doc.setFontSize(size);
  while (size > 15 && doc.getTextWidth(data.name) > avail) { size -= 0.5; doc.setFontSize(size); }
  if (doc.getTextWidth(data.name) > avail) {
    lines = (doc.splitTextToSize(data.name, avail) as string[]).slice(0, 2);
    size = 14; doc.setFontSize(size);
  }
  text(doc, DEEP);
  const lh = size * 0.3528 * 1.02;
  let ny = Y + 20.5;
  lines.forEach((l, i) => doc.text(l, tx, ny + i * lh, { charSpace: -0.25 }));
  ny += (lines.length - 1) * lh;
  doc.setFont("Inter", "bold").setFontSize(8.2); text(doc, CARD_ACCENT);
  doc.text((doc.splitTextToSize(position, avail) as string[])[0] ?? "", tx, ny + 4.6);

  const my = Y + 31.6 + (lines.length - 1) * (lh - 1.2);
  const cols: [string, string, number][] = [["DEPARTMENT", data.department, 0], ["MEMBER ID", code, 27]];
  for (const [k, v, dx] of cols) {
    doc.setFont("Inter", "bold").setFontSize(4.3); text(doc, CARD_MUTED);
    doc.text(k, tx + dx, my, { charSpace: 0.35 });
    doc.setFontSize(7.2); text(doc, DEEP);
    doc.text((doc.splitTextToSize(v, dx ? 26 : 25) as string[])[0] ?? "", tx + dx, my + 3.6);
  }

  const fcy = Y + H - 5.6;
  doc.setFont("Inter", "bold").setFontSize(4.4); text(doc, CARD_MUTED);
  doc.text("BUILD · IMPROVE · SUPPORT", X + 4.5, fcy + 0.5, { charSpace: 0.45 });
  pill(doc, roleLabel, right, fcy, FOREST, [255, 255, 255], 4.6, 4.6, 0.4);
  cropMarks(doc, PW, PH);

  // ---- back
  doc.addPage([PW, PH], "landscape");
  cardBackground(doc, PW, PH, { cx: X - 5, cy: Y + H + 8, r: 37, r2: 25 });
  doc.addImage(LOGO_PNG, "PNG", X + 4.5, Y + 4, 5, 5);
  doc.setFont("InterTight", "bold").setFontSize(8.6); text(doc, DEEP);
  doc.text("PINCODE IT", X + 11, Y + 7.8);

  const qr = await QRCode.toDataURL(`${siteUrl()}/team/${data.userId}`, { margin: 0, width: 300, color: { dark: "#0B3D2E", light: "#FFFFFF" } });
  const qs = 24.2, qx = X + W - 4.5 - qs, qy = Y + 3.6;
  fill(doc, [255, 255, 255]); doc.roundedRect(qx, qy, qs, qs, 3.5, 3.5, "F");
  doc.addImage(qr, "PNG", qx + 1.9, qy + 1.9, qs - 3.8, qs - 3.8);
  doc.setFont("Inter", "bold").setFontSize(3.9); text(doc, CARD_MUTED);
  doc.text("SCAN TO OPEN PROFILE", qx + qs / 2, qy + qs + 3.4, { align: "center", charSpace: 0.3 });

  const bx = X + 4.5, bw = qx - bx - 3;
  doc.setFont("Inter", "bold").setFontSize(4.4); text(doc, CARD_ACCENT);
  doc.text("CARD HOLDER", bx, Y + 15.2, { charSpace: 0.45 });
  doc.setFont("InterTight", "bold").setFontSize(15); text(doc, DEEP);
  let nsz = 15; doc.setFontSize(nsz);
  while (nsz > 10 && doc.getTextWidth(data.name) > bw) { nsz -= 0.5; doc.setFontSize(nsz); }
  doc.text((doc.splitTextToSize(data.name, bw) as string[])[0] ?? "", bx, Y + 20.6, { charSpace: -0.15 });
  doc.setFont("Inter", "normal").setFontSize(6.2); text(doc, CARD_MUTED);
  doc.text((doc.splitTextToSize(data.email, bw) as string[])[0] ?? "", bx, Y + 25.2);
  doc.setFontSize(5.2);
  doc.text("If found, please return to", bx, Y + 33);
  doc.setFont("Inter", "bold"); text(doc, DEEP); doc.text("PINCODE IT", bx, Y + 36.2);
  doc.setFont("Inter", "normal"); text(doc, CARD_MUTED);
  doc.text("admin@pincodeit.com · Dhaka, Bangladesh", bx, Y + 39.4);

  doc.setFont("Inter", "bold").setFontSize(4.4); text(doc, CARD_MUTED);
  doc.text("BUILD · IMPROVE · SUPPORT", X + 4.5, fcy + 0.5, { charSpace: 0.45 });
  pill(doc, code, right, fcy, FOREST, [255, 255, 255], 4.6, 4.6, 0.4);
  cropMarks(doc, PW, PH);
  return new Uint8Array(doc.output("arraybuffer"));
}

export function welcomeEmail(data: WelcomeData): { subject: string; html: string; text: string } {
  const n = escapeHtml(data.name);
  const first = escapeHtml(data.name.trim().split(/\s+/)[0] || data.name);
  const pos = escapeHtml(data.jobTitle || ROLE_LABEL[data.role] || "Team Member");
  const dep = escapeHtml(data.department);
  const code = escapeHtml(memberCode(data.memberNo, data.joinedAt));
  const role = escapeHtml((ROLE_LABEL[data.role] ?? data.role).toUpperCase());
  const url = escapeHtml(`${siteUrl()}/dashboard`);
  const tour = escapeHtml(`${siteUrl()}/welcome`);
  const logo = escapeHtml(`${siteUrl()}/brand/pincode-mark.png`);
  const font = "'Inter Tight','Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const body = "'Inter','Segoe UI',Roboto,Helvetica,Arial,sans-serif";
  const tile = (num: string, title: string, text: string) =>
    `<td width="33%" valign="top" class="tilecell" style="padding:0 4px;"><table class="sep" border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td bgcolor="#0E3A2D" style="background-color:#0E3A2D;border:1px solid #1B5A45;border-radius:14px;padding:14px 14px 12px;"><div style="font-family:${font};font-size:20px;font-weight:800;color:#00E894;line-height:1;">${num}</div><div style="font-family:${body};font-size:13px;font-weight:700;color:#FFFFFF;padding-top:8px;">${title}</div><div style="font-family:${body};font-size:11px;color:#9CC7B6;padding-top:3px;line-height:1.4;">${text}</div></td></tr></table></td>`;
  const html = `<!DOCTYPE html PUBLIC "-//W3C//DTD XHTML 1.0 Transitional//EN" "http://www.w3.org/TR/xhtml1/DTD/xhtml1-transitional.dtd">
<html xmlns="http://www.w3.org/1999/xhtml" lang="en"><head><meta http-equiv="Content-Type" content="text/html; charset=UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light only"><title>Welcome to PINCODE IT</title>
<style type="text/css">body,table,td,a{-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%}table,td{mso-table-lspace:0pt;mso-table-rspace:0pt}img{-ms-interpolation-mode:bicubic;border:0;height:auto;line-height:100%;outline:none;text-decoration:none}table{border-collapse:collapse!important}table.sep{border-collapse:separate!important}body{height:100%!important;margin:0!important;padding:0!important;width:100%!important;background-color:#06241B}@media screen and (max-width:640px){.container{width:100%!important}.pad{padding:28px 20px!important}.h1{font-size:34px!important}.tilecell{display:block!important;width:100%!important;padding:0 0 8px!important}}</style></head>
<body style="margin:0;padding:0;background-color:#06241B;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">Your joining letter and staff ID card are attached. Open your workspace and take the quick tour.</div>
<table border="0" cellpadding="0" cellspacing="0" width="100%" bgcolor="#06241B" style="background-color:#06241B;"><tr><td align="center" style="padding:24px 10px;">
<table border="0" cellpadding="0" cellspacing="0" width="640" class="container" bgcolor="#0A3326" style="width:640px;max-width:640px;background-color:#0A3326;background-image:linear-gradient(160deg,#0E5A44 0%,#06241B 55%);border-radius:28px;overflow:hidden;">
<tr><td class="pad" style="padding:32px 40px 8px;"><table border="0" cellpadding="0" cellspacing="0" width="100%"><tr>
<td valign="middle"><table border="0" cellpadding="0" cellspacing="0"><tr><td valign="middle"><img src="${logo}" alt="" width="32" height="32" style="display:block;" /></td><td valign="middle" style="padding-left:10px;font-family:${font};font-size:17px;font-weight:800;color:#FFFFFF;letter-spacing:0.3px;">PINCODE IT</td></tr></table></td>
<td align="right" valign="middle"><span style="display:inline-block;border:1px solid #1F8A66;border-radius:99px;padding:6px 12px;font-family:${body};font-size:10px;font-weight:700;color:#00E894;letter-spacing:1.5px;">TEAM WORKSPACE</span></td></tr></table></td></tr>
<tr><td class="pad" style="padding:30px 40px 0;"><div style="font-family:${body};font-size:11px;font-weight:700;color:#00E894;letter-spacing:2.2px;">SURPRISE, YOU&rsquo;RE IN</div>
<div class="h1" style="font-family:${font};font-size:46px;font-weight:800;color:#FFFFFF;line-height:1;letter-spacing:-2px;padding-top:14px;">Welcome to the team,<br /><span style="color:#00E894;">${first}.</span></div>
<div style="font-family:${body};font-size:15px;color:#B7D9CB;line-height:1.65;padding-top:16px;">We are glad to have you as <strong style="color:#FFFFFF;">${pos}</strong> in the <strong style="color:#FFFFFF;">${dep}</strong> team. Your workspace is live, and your joining letter and staff ID card are attached to this email.</div></td></tr>
<tr><td class="pad" style="padding:26px 40px 0;"><table border="0" cellpadding="0" cellspacing="0" width="100%"><tr><td bgcolor="#E8F6EF" style="background-color:#E8F6EF;background-image:linear-gradient(135deg,#F4FFFA,#CDEEDD);border-radius:20px;padding:20px 22px;">
<table border="0" cellpadding="0" cellspacing="0" width="100%"><tr>
<td valign="top"><div style="font-family:${body};font-size:9px;font-weight:700;color:#4F6A5F;letter-spacing:1.8px;">STAFF ID</div>
<div style="font-family:${font};font-size:26px;font-weight:800;color:#0B2A20;line-height:1.05;letter-spacing:-1px;padding-top:6px;">${n}</div>
<div style="font-family:${body};font-size:13px;font-weight:700;color:#0B8F62;padding-top:6px;">${pos}</div></td>
<td align="right" valign="top" style="padding-left:12px;"><span style="display:inline-block;background-color:#0B3D2E;border-radius:99px;padding:6px 12px;font-family:${body};font-size:9px;font-weight:800;color:#FFFFFF;letter-spacing:1.4px;">${role}</span></td></tr></table>
<table border="0" cellpadding="0" cellspacing="0" width="100%" style="margin-top:14px;border-top:1px dashed #9CCDB6;"><tr>
<td style="padding-top:12px;"><div style="font-family:${body};font-size:9px;font-weight:700;color:#4F6A5F;letter-spacing:1.5px;">DEPARTMENT</div><div style="font-family:${body};font-size:13px;font-weight:800;color:#0B2A20;padding-top:2px;">${dep}</div></td>
<td align="right" style="padding-top:12px;"><div style="font-family:${body};font-size:9px;font-weight:700;color:#4F6A5F;letter-spacing:1.5px;">MEMBER ID</div><div style="font-family:${body};font-size:13px;font-weight:800;color:#0B2A20;padding-top:2px;">${code}</div></td></tr></table>
</td></tr></table></td></tr>
<tr><td class="pad" align="center" style="padding:28px 40px 0;"><table border="0" cellpadding="0" cellspacing="0"><tr>
<td align="center" bgcolor="#00E894" style="background-color:#00E894;background-image:linear-gradient(90deg,#00E894,#00D5A3);border-radius:99px;"><a href="${url}" target="_blank" style="display:inline-block;padding:15px 30px;font-family:${body};font-size:15px;font-weight:800;color:#06241B;text-decoration:none;">Open your workspace &rarr;</a></td>
<td width="10"></td>
<td align="center" style="border:1px solid #2E8F6E;border-radius:99px;"><a href="${tour}" target="_blank" style="display:inline-block;padding:14px 22px;font-family:${body};font-size:14px;font-weight:700;color:#FFFFFF;text-decoration:none;">Take the tour</a></td></tr></table>
<div style="font-family:${body};font-size:12px;color:#8FB8A8;padding-top:10px;">Flip your ID card and tick off your first steps.</div></td></tr>
<tr><td class="pad" style="padding:26px 36px 0;"><table border="0" cellpadding="0" cellspacing="0" width="100%"><tr>${tile("01", "Tasks &amp; projects", "Plan, assign, ship.")}${tile("02", "Team chat", "Channels and DMs.")}${tile("03", "Notepad", "Write in English or &#2476;&#2494;&#2434;&#2482;&#2494;.")}</tr></table></td></tr>
<tr><td class="pad" style="padding:30px 40px 30px;"><table border="0" cellpadding="0" cellspacing="0" width="100%" style="border-top:1px solid #1B5A45;"><tr><td align="center" style="padding-top:20px;font-family:${body};font-size:12px;color:#9CC7B6;line-height:1.7;">Technology that moves business forward.<br />admin@pincodeit.com &bull; Dhaka, Bangladesh<br /><span style="font-size:10px;letter-spacing:1.6px;color:#00E894;font-weight:700;">BUILD &middot; IMPROVE &middot; SUPPORT</span></td></tr></table></td></tr>
</table></td></tr></table></body></html>`;
  const plain = `Dear ${data.name},

We are thrilled to officially welcome you as ${data.jobTitle || ROLE_LABEL[data.role] || "Team Member"} in our ${data.department} team at PINCODE IT.

Our workspace is built for what comes next, helping us code with simplicity and move business forward. Your official joining letter and staff ID card are attached to this message.

Open your workspace:
${siteUrl()}/dashboard

Take the tour (flip your ID card, tick off your first steps):
${siteUrl()}/welcome

Technology that moves business forward.
PINCODE IT • Dhaka, Bangladesh
admin@pincodeit.com • www.pincodeit.com
Built for what comes next.`;
  return { subject: "Welcome aboard! Your joining letter and staff ID are attached", html, text: plain };
}
