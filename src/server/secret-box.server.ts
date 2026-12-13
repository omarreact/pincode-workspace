import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";

/**
 * Encrypts small secrets (GitHub token, webhook secret) before they are stored.
 * AES-256-GCM; the key is derived from BETTER_AUTH_SECRET, so a leaked database
 * dump or backup alone does not reveal them. Values without the `enc:v1:`
 * prefix are legacy plaintext and are returned as-is (and upgraded on next read).
 */
const PREFIX = "enc:v1:";

function key(): Buffer {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret || secret.length < 16) throw new Error("BETTER_AUTH_SECRET is required to protect stored secrets.");
  return Buffer.from(hkdfSync("sha256", secret, "pincode-workspace", "settings-secrets-v1", 32));
}

export function isEncrypted(value: string): boolean {
  return value.startsWith(PREFIX);
}

export function sealSecret(plain: string): string {
  if (!plain) return plain;
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key(), iv);
  const body = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return PREFIX + Buffer.concat([iv, cipher.getAuthTag(), body]).toString("base64");
}

export function openSecret(stored: string): string {
  if (!stored || !isEncrypted(stored)) return stored;
  const raw = Buffer.from(stored.slice(PREFIX.length), "base64");
  const decipher = createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8");
}
