/**
 * Transactional email over HTTPS (no extra dependency). Two providers:
 *  - Cloudflare Email Service: `CLOUDFLARE_ACCOUNT_ID` + `CLOUDFLARE_EMAIL_API_TOKEN` + `MAIL_FROM`
 *  - Resend: `RESEND_API_KEY` + `MAIL_FROM`
 * Cloudflare is used when both of its variables are set, otherwise Resend.
 *
 * Off until a provider and `MAIL_FROM` are set, so deploying this changes
 * nothing for a workspace that has not configured a mail service.
 */

const RESEND_ENDPOINT = "https://api.resend.com/emails";

type Env = Record<string, string | undefined>;

function cloudflareMail(env: Env): boolean {
  return Boolean(env.CLOUDFLARE_ACCOUNT_ID?.trim() && env.CLOUDFLARE_EMAIL_API_TOKEN?.trim());
}

export function mailConfigured(env: Env = process.env): boolean {
  return Boolean(env.MAIL_FROM?.trim() && (cloudflareMail(env) || env.RESEND_API_KEY?.trim()));
}

/** "Name <a@b.com>" or "a@b.com" -> Cloudflare's { address, name } object. */
function parseFrom(from: string): { address: string; name?: string } {
  const match = /^\s*(.*?)\s*<([^>]+)>\s*$/.exec(from);
  if (!match) return { address: from.trim() };
  const name = match[1].replace(/^"|"$/g, "");
  return name ? { address: match[2].trim(), name } : { address: match[2].trim() };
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
  if (cloudflareMail(process.env)) {
    const { attachments, ...rest } = mail;
    const res = await fetch(`https://api.cloudflare.com/client/v4/accounts/${process.env.CLOUDFLARE_ACCOUNT_ID!.trim()}/email/sending/send`, {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.CLOUDFLARE_EMAIL_API_TOKEN!.trim()}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: parseFrom(process.env.MAIL_FROM!),
        to,
        ...rest,
        ...(attachments?.length ? { attachments: attachments.map((a) => ({ content: a.content, filename: a.filename, type: "application/pdf", disposition: "attachment" })) } : {}),
      }),
    });
    const body = (await res.json().catch(() => null)) as { success?: boolean; errors?: { code: number; message: string }[] } | null;
    if (!res.ok || body?.success === false) {
      const detail = body?.errors?.map((e) => `${e.code}`).join(",") ?? String(res.status);
      throw new Error(`Mail service refused the message (${detail}).`);
    }
    return;
  }
  const res = await fetch(RESEND_ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.MAIL_FROM, to, ...mail }),
  });
  if (!res.ok) throw new Error(`Mail service refused the message (${res.status}).`);
}
