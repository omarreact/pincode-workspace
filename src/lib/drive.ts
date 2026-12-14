import { toast } from "sonner";
import { driveShare, driveUploadTarget } from "@/server/fns";

export type DriveSaved = { id: string; name: string; link: string };

const AUTO_KEY = "pin-drive-autosave";
export const getAutoSave = () => {
  try { return localStorage.getItem(AUTO_KEY) === "1"; } catch { return false; }
};
export const setAutoSave = (on: boolean) => {
  try { localStorage.setItem(AUTO_KEY, on ? "1" : "0"); } catch { /* private mode */ }
};

/** Upload a file or blob into the member's own Drive (PINCODE Workspace / <sub>), straight from the browser. */
export async function saveToDrive(blob: Blob, name: string, sub: "Received files" | "Files"): Promise<DriveSaved> {
  const { accessToken, folderId } = await driveUploadTarget({ data: { sub } });
  const mime = blob.type || "application/octet-stream";
  const start = await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=resumable&fields=id,name,webViewLink", {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json; charset=UTF-8", "x-upload-content-type": mime, "x-upload-content-length": String(blob.size) },
    body: JSON.stringify({ name, parents: [folderId] }),
  });
  const session = start.headers.get("location");
  if (!start.ok || !session) throw new Error("Google Drive refused the upload.");
  const done = await fetch(session, { method: "PUT", headers: { "content-type": mime }, body: blob });
  if (!done.ok) throw new Error("The upload to Google Drive failed.");
  const f = (await done.json()) as { id: string; name: string; webViewLink?: string };
  return { id: f.id, name: f.name, link: f.webViewLink ?? `https://drive.google.com/file/d/${f.id}/view` };
}

/** Make a Drive file viewable by anyone with the link and copy that link. */
export async function shareDriveFile(id: string): Promise<string> {
  const { link } = await driveShare({ data: { fileId: id } });
  try { await navigator.clipboard?.writeText(link); toast.success("Share link copied."); } catch { /* clipboard blocked */ }
  return link;
}
