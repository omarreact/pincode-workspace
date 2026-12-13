/**
 * Transactional email through Resend's HTTPS API (no extra dependency).
 *
 * Off until both `RESEND_API_KEY` and `MAIL_FROM` are set, so deploying this
 * changes nothing for a workspace that has not configured a mail service.
 */

const ENDPOINT = "https://api.resend.com/emails";

export function mailConfigured(env: Record<string, string | undefined> = process.env): boolean {
  return Boolean(env.RESEND_API_KEY?.trim() && env.MAIL_FROM?.trim());
}

/** Sign-in is blocked until the address is verified only when explicitly switched on AND mail works. */
export function verificationRequired(env: Record<string, string | undefined> = process.env): boolean {
  return mailConfigured(env) && env.EMAIL_VERIFICATION_REQUIRED === "1";
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);
}

export function verificationEmail(name: string, url: string): { subject: string; html: string; text: string } {
  const safeName = escapeHtml(name || "there");
  return {
    subject: "Verify your email for PINCODE IT Team Workspace",
    html: `<p>Hi ${safeName},</p><p>Confirm your email address to finish setting up your account.</p><p><a href="${escapeHtml(url)}">Verify my email</a></p><p>If you did not create this account you can ignore this message.</p>`,
    text: `Hi ${name || "there"},\n\nConfirm your email address: ${url}\n\nIf you did not create this account you can ignore this message.`,
  };
}

export type MailAttachment = { filename: string; content: string };

export async function sendMail(to: string, mail: { subject: string; html: string; text: string; attachments?: MailAttachment[] }): Promise<void> {
  if (!mailConfigured()) return;
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, ...mail }),
  });
  if (!res.ok) throw new Error(`Mail service refused the message (${res.status}).`);
}
