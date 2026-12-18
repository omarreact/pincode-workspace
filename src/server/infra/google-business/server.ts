import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { agencyDb } from "@/server/infra/agency/firebase-admin";
import { PINCODE_BRAND } from "@/server/infra/brand/pincode";
import type { PostDraft } from "./content";
import { postPreview } from "./content";
import { recordInfra } from "@/server/infra/api.server";

/**
 * Google OAuth client for Business Profile. GOOGLE_CLIENT_ID/SECRET already name the team
 * app's Google sign-in client, so GBP_CLIENT_ID/SECRET are read first and GOOGLE_* is the fallback.
 */
export function gbpClientId() { return process.env.GBP_CLIENT_ID?.trim() || process.env.GOOGLE_CLIENT_ID?.trim() || ""; }
export function gbpClientSecret() { return process.env.GBP_CLIENT_SECRET?.trim() || process.env.GOOGLE_CLIENT_SECRET?.trim() || ""; }
export const GBP_CALLBACK_PATH = "/api/infra/google-business/oauth/callback";

const doc = () => agencyDb().collection("admin_integrations").doc("google_business_profile");
const CONFIG_ERROR = "Google Business Profile is not configured or authorized.";
type TokenCipher = { iv: string; tag: string; data: string };
function key() {
  const value = process.env.GBP_TOKEN_ENCRYPTION_KEY || "";
  const raw = Buffer.from(value, "base64");
  if (raw.length !== 32) throw new Error("GBP_TOKEN_ENCRYPTION_KEY must be 32 random bytes encoded in base64");
  return raw;
}
export function encryptToken(token: string): TokenCipher {
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return { iv: iv.toString("base64"), tag: cipher.getAuthTag().toString("base64"), data: data.toString("base64") };
}
function decryptToken(value: TokenCipher) {
  const decipher = createDecipheriv("aes-256-gcm", key(), Buffer.from(value.iv, "base64"));
  decipher.setAuthTag(Buffer.from(value.tag, "base64"));
  return Buffer.concat([decipher.update(Buffer.from(value.data, "base64")), decipher.final()]).toString("utf8");
}
export async function persistRefreshToken(refreshToken: string, accountId: string) {
  if (!refreshToken) throw new Error("Google did not provide offline authorization");
  await doc().set({ token: encryptToken(refreshToken), accountId, authorizedAt: new Date().toISOString() });
}
async function refreshToken() {
  if (process.env.GOOGLE_REFRESH_TOKEN) return process.env.GOOGLE_REFRESH_TOKEN;
  const snapshot = await doc().get();
  const encrypted = snapshot.data()?.token as TokenCipher | undefined;
  if (!encrypted) throw new Error(CONFIG_ERROR);
  return decryptToken(encrypted);
}
function clientCredentials() {
  const id = gbpClientId(), secret = gbpClientSecret();
  if (!id || !secret) throw new Error(CONFIG_ERROR);
  return { id, secret };
}
export function oauthReady() {
  return Boolean(gbpClientId() && gbpClientSecret() &&
    process.env.GBP_TOKEN_ENCRYPTION_KEY && process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_PRIVATE_KEY);
}
export async function accessToken(): Promise<string> {
  const { id, secret } = clientCredentials();
  const token = await refreshToken();
  const response = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: token, grant_type: "refresh_token" }),
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google OAuth token refresh failed; reconnect the account");
  const data = await response.json() as { access_token?: string };
  if (!data.access_token) throw new Error("Google OAuth token response was incomplete");
  return data.access_token;
}
function locationId() {
  const id = (process.env.GBP_LOCATION_ID || "").replace(/^locations\//, "");
  if (!/^\d+$/.test(id)) throw new Error("GBP_LOCATION_ID must be a Google numeric location ID");
  return id;
}
function accountId() {
  const id = (process.env.GBP_ACCOUNT_ID || "").replace(/^accounts\//, "");
  if (!/^\d+$/.test(id)) throw new Error("GBP_ACCOUNT_ID must be a Google numeric account ID for publishing posts");
  return id;
}
async function googleRequest(url: string, init: RequestInit) {
  const response = await fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: "Bearer " + await accessToken() },
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!response.ok) throw new Error("Google Business Profile returned HTTP " + response.status + ". Verify API access, permissions and location ID.");
  // validateOnly PATCH can return HTTP 200 with an empty response body.
  const raw = await response.text();
  if (!raw.trim()) return { validated: true };
  try { return JSON.parse(raw) as Record<string, unknown>; }
  catch { throw new Error("Google Business Profile returned an invalid JSON response"); }
}
export async function getRemoteLocation() {
  const name = "locations/" + locationId();
  const readMask = "title,websiteUri,phoneNumbers,regularHours,storefrontAddress";
  return googleRequest("https://mybusinessbusinessinformation.googleapis.com/v1/" + name +
    "?readMask=" + encodeURIComponent(readMask), { method: "GET" });
}
export async function publishPost(draft: PostDraft) {
  const payload = postPreview(draft);
  return googleRequest("https://mybusiness.googleapis.com/v4/accounts/" +
    accountId() + "/locations/" + locationId() + "/localPosts", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
  });
}
export type EditableField = "websiteUri" | "phoneNumbers" | "regularHours" | "storefrontAddress";
export function locationPatchPreview(fields: EditableField[]) {
  const allowed = [...new Set(fields)];
  if (!allowed.length) throw new Error("Choose at least one field to update");
  const period = PINCODE_BRAND.businessHours.days.map(day => ({
    openDay: day, closeDay: day,
    openTime: { hours: 9, minutes: 0 }, closeTime: { hours: 17, minutes: 0 },
  }));
  const values: Record<EditableField, unknown> = {
    websiteUri: PINCODE_BRAND.website,
    phoneNumbers: { primaryPhone: "+8801878550385" },
    regularHours: { periods: period },
    storefrontAddress: {
      regionCode: "BD", administrativeArea: "Dhaka", locality: "Dhaka",
      postalCode: "1229", addressLines: ["Patira Bazar, Opposite of Purbachal Sector #1, Tolna, Khilkhet"],
    },
  };
  return {
    name: "locations/" + (process.env.GBP_LOCATION_ID || "CONFIGURE_LOCATION_ID").replace(/^locations\//, ""),
    updateMask: allowed.join(","),
    location: Object.fromEntries(allowed.map(field => [field, values[field]])),
  };
}
export async function updateLocation(fields: EditableField[], validateOnly = true) {
  const preview = locationPatchPreview(fields);
  locationId(); // always verify target before sending
  const url = "https://mybusinessbusinessinformation.googleapis.com/v1/" + preview.name +
    "?updateMask=" + encodeURIComponent(preview.updateMask) +
    "&validateOnly=" + (validateOnly ? "true" : "false");
  return googleRequest(url, {
    method: "PATCH", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(preview.location),
  });
}
export async function auditGBP(action: string, actorId: string, details: Record<string, unknown>) {
  // Shared activity log first (best effort), then the admin app's Firestore audit, which callers rely on.
  await recordInfra(actorId, "google-business." + action, "google_business_profile",
    Object.keys(details).sort().join(","));
  await agencyDb().collection("admin_audit").add({
    action, actorId, details, createdAt: new Date().toISOString(), source: "google-business-profile",
  });
}
