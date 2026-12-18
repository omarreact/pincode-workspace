import { getStorage } from "firebase-admin/storage";
import { agencyApp } from "@/server/infra/agency/firebase-admin";
import { AgencyError } from "@/server/infra/agency/operations-server";

export function agencyBucket() {
  const bucketName = process.env.FIREBASE_STORAGE_BUCKET?.trim();
  if (!bucketName || !/^[a-z0-9][a-z0-9._-]{2,220}$/.test(bucketName)) {
    throw new AgencyError(503, "storage", "Private Firebase Storage bucket is not configured");
  }
  return getStorage(agencyApp()).bucket(bucketName);
}
export async function signedUpload(key: string, contentType: string) {
  const [url] = await agencyBucket().file(key).getSignedUrl({
    version: "v4", action: "write", expires: Date.now() + 10 * 60 * 1000,
    contentType,
  });
  return url;
}
export async function signedDownload(key: string, filename: string) {
  const disposition = "attachment; filename=\"" + filename.replace(/[^a-zA-Z0-9._-]/g, "_") + "\"";
  const [url] = await agencyBucket().file(key).getSignedUrl({
    version: "v4", action: "read", expires: Date.now() + 5 * 60 * 1000,
    responseDisposition: disposition,
  });
  return url;
}
