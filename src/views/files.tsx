import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { Cloud } from "lucide-react";
import { toast } from "sonner";
import { Button, Card, Empty, Field, Input, Page, Select } from "@/components/ui";
import { UserAvatar } from "@/components/user-avatar";
import { bytes, errText, shortStamp } from "@/lib/workspace/format";
import { saveToDrive, shareDriveFile } from "@/lib/drive";
import { UploadTray } from "@/components/upload-tray";
import { fileDownloadUrl, uploadInChunks } from "@/lib/workspace/transfer";
import { useUploadQueue } from "@/lib/workspace/use-upload-queue";
import { createFolder, createShare, fileAction, grantFile, listMembers, loadFiles, loadProjects, readFile, revokeShare } from "@/server/fns";

export function FilesPage({ view = "browse", folder, project }: { view?: string; folder?: string; project?: string; onNavigate?: (next: { view?: string; folder?: string; project?: string }) => void }) {
  const client = useQueryClient();
  const listing = useQuery({ queryKey: ["files", view, folder ?? "", project ?? ""], queryFn: () => loadFiles({ data: { view, folderId: folder, projectId: project } }) });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const [folderName, setFolderName] = useState("");
  const [dropping, setDropping] = useState(false);
  const queue = useUploadQueue();
  const data = listing.data;

  function queueFiles(picked: File[]) {
    if (!picked.length) return;
    queue.add(picked, { folderId: folder, projectId: project }, async () => {
      toast.success("Uploaded.");
      await client.invalidateQueries({ queryKey: ["files"] });
    });
  }

  async function refresh() {
    await client.invalidateQueries({ queryKey: ["files"] });
  }

  return (
    <Page
      title={view === "browse" ? "File manager" : view === "shared" ? "Shared with me" : view === "recent" ? "Recent files" : view === "starred" ? "Starred" : view === "trash" ? "Trash" : "File activity"}
      lede="Files are stored on the office file store when this server has a data directory. Large archives upload in pieces, with progress, and are checked with SHA-256."
    >
      <div
        onDragOver={(event) => { if (view === "browse" && event.dataTransfer.types.includes("Files")) { event.preventDefault(); setDropping(true); } }}
        onDragLeave={(event) => { if (event.currentTarget === event.target) setDropping(false); }}
        onDrop={(event) => { if (view !== "browse") return; event.preventDefault(); setDropping(false); queueFiles(Array.from(event.dataTransfer.files)); }}
        className={dropping ? "rounded-xl outline-2 outline-dashed outline-accent" : undefined}
      >
      {view === "browse" ? (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          {(data?.crumbs ?? []).map((crumb) => (
            <Link key={crumb.id ?? "root"} to="/files" search={{ folder: crumb.id ?? undefined, project }} className="text-accent">{crumb.name}</Link>
          ))}
          <form className="ml-auto flex gap-2" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await createFolder({ data: { name: folderName, parentId: folder, projectId: project } });
              setFolderName("");
              await refresh();
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Input value={folderName} onChange={(event) => setFolderName(event.target.value)} placeholder="New folder" />
            <Button type="submit" variant="outline">Create</Button>
          </form>
          <Select value={project ?? ""} onChange={(event) => { window.location.assign(event.target.value ? `/files?project=${event.target.value}` : "/files"); }}>
            <option value="">Any project</option>
            {(projects.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
          </Select>
          <label className="pin-btn-primary inline-flex h-10 cursor-pointer items-center rounded-full px-4 text-sm font-semibold">
            {queue.active ? "Add more files" : "Upload files"}
            <input className="hidden" type="file" multiple onChange={(event) => {
              const picked = Array.from(event.target.files ?? []);
              event.target.value = "";
              queueFiles(picked);
            }} />
          </label>
        </div>
      ) : null}
      <UploadTray items={queue.items} onCancel={queue.cancel} onRetry={queue.retry} className="mt-3" />
      {view === "activity" ? (
        <Card>
          {(data?.activity ?? []).map((item) => <div key={item.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0"><UserAvatar userId={item.actorId} name={item.actor} size={32} /><p className="min-w-0 flex-1 text-sm">{item.actor} {item.action} {item.detail}</p><span className="shrink-0 text-xs text-muted">{shortStamp(item.createdAt)}</span></div>)}
        </Card>
      ) : (
        <div className="grid gap-2">
          {(data?.folders ?? []).map((item) => (
            <Link key={item.id} to="/files" search={{ folder: item.id, project: project }} className="rounded-md border border-line bg-surface px-3 py-3 text-sm font-medium">{item.name}</Link>
          ))}
          {(data?.files ?? []).map((file) => (
            <div key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-line bg-surface px-3 py-2 text-sm">
              <Link to="/files/$id" params={{ id: file.id }} className="font-medium">{file.name}</Link>
              <span className="text-xs text-muted">{bytes(file.sizeBytes)} · v{file.version} · {file.ownerName}</span>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={async () => { await fileAction({ data: { id: file.id, action: "star" } }); await refresh(); }}>{file.starred ? "Unstar" : "Star"}</Button>
                {view === "trash" ? (
                  <Button variant="ghost" onClick={async () => { await fileAction({ data: { id: file.id, action: "restore" } }); await refresh(); }}>Restore</Button>
                ) : (
                  <Button variant="ghost" onClick={async () => { await fileAction({ data: { id: file.id, action: "trash" } }); await refresh(); }}>Trash</Button>
                )}
              </div>
            </div>
          ))}
          {(data?.files ?? []).length === 0 && (data?.folders ?? []).length === 0 ? <Empty title="Nothing in this view" body="Upload a document, archive, image, or source file. The office limit starts at 500 MB." /> : null}
        </div>
      )}
      </div>
    </Page>
  );
}

export function FileDetail({ id }: { id: string }) {
  const client = useQueryClient();
  const file = useQuery({ queryKey: ["file", id], queryFn: () => readFile({ data: { id } }) });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers() });
  const [shareUser, setShareUser] = useState("");
  const [name, setName] = useState("");
  const data = file.data;
  if (file.isPending) return <div className="h-40 animate-pulse rounded-lg bg-surface-2" />;
  if (file.isError || !data) return <Empty title="File unavailable" body={file.error ? errText(file.error) : "Not found."} />;

  const preview = data.preview === "image"
    ? <img src={data.content ? `data:${data.mime};base64,${data.content}` : fileDownloadUrl(id)} alt={data.file.name} className="max-h-96 rounded-md border border-line" />
    : data.preview === "audio"
      ? <audio controls preload="metadata" src={fileDownloadUrl(id)} className="w-full" />
    : data.preview === "video"
      ? <video controls preload="metadata" src={fileDownloadUrl(id)} className="max-h-96 w-full rounded-md border border-line bg-black" />
    : data.preview === "text"
      ? <pre className="max-h-96 overflow-auto rounded-md bg-surface-2 p-3 font-mono text-xs">{data.text}</pre>
      : <p className="text-sm text-muted">Preview is not available for this type. Download streams the file instead of loading it into the page.</p>;

  return (
    <Page title={data.file.name} lede={`${bytes(data.file.sizeBytes)} · version ${data.file.version} · ${data.file.ownerName}${data.sha256 ? ` · ${data.sha256.slice(0, 12)}` : ""}`} actions={<>
      <a className="pin-btn-primary inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold" href={fileDownloadUrl(id)}>Download</a>
      <Button variant="outline" onClick={async () => {
        try {
          const res = await fetch(fileDownloadUrl(id), { credentials: "include" });
          if (!res.ok) throw new Error("Could not read the file.");
          const saved = await saveToDrive(await res.blob(), data.file.name, "Files");
          toast.success("Saved to your Google Drive.");
          await shareDriveFile(saved.id);
        } catch (e) {
          toast.error(e instanceof Error ? e.message : "Could not save to Google Drive.");
        }
      }}><Cloud className="size-4" /> Save to Drive + share link</Button></>
    }>
      <Card>{preview}</Card>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <form className="flex gap-2" onSubmit={async (event) => {
            event.preventDefault();
            await fileAction({ data: { id, action: "rename", name } });
            toast.success("Renamed.");
            await client.invalidateQueries({ queryKey: ["file", id] });
          }}>
            <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Rename" />
            <Button type="submit" variant="outline">Rename</Button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button variant="outline" onClick={async () => { const copy = await fileAction({ data: { id, action: "copy" } }); toast.success("Copied."); if (copy && "id" in copy && copy.id) window.location.assign(`/files/${copy.id}`); }}>Copy</Button>
            <Button variant="ghost" onClick={async () => { await fileAction({ data: { id, action: "trash" } }); toast.success("Moved to trash."); }}>Trash</Button>
          </div>
          <h3 className="mt-4 text-sm font-semibold">Versions</h3>
          {data.versions.map((version) => (
            <div key={version.id} className="mt-2 flex items-center justify-between text-sm">
              <span>v{version.version} · {version.name}</span>
              <button className="text-xs text-accent" onClick={async () => { await fileAction({ data: { id, action: "restore-version", versionId: version.id } }); await client.invalidateQueries({ queryKey: ["file", id] }); }}>Restore</button>
            </div>
          ))}
        </Card>
        <Card>
          <h3 className="text-sm font-semibold">Share with a teammate</h3>
          <form className="mt-2 flex gap-2" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await grantFile({ data: { fileId: id, userId: shareUser } });
              toast.success("Access granted.");
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Select value={shareUser} onChange={(event) => setShareUser(event.target.value)} required>
              <option value="">Teammate</option>
              {(members.data ?? []).map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
            </Select>
            <Button type="submit" variant="outline">Grant</Button>
          </form>
          <Button className="mt-3" variant="outline" onClick={async () => {
            try {
              const share = await createShare({ data: { fileId: id, days: 7 } });
              await navigator.clipboard.writeText(`${window.location.origin}/s/${share.token}`);
              toast.success("Expiring link copied.");
              await client.invalidateQueries({ queryKey: ["file", id] });
            } catch (error) {
              toast.error(errText(error));
            }
          }}>Copy 7-day link</Button>
          {data.shares.map((share) => (
            <div key={share.id} className="mt-2 flex items-center justify-between text-xs">
              <span className="truncate">{share.token.slice(0, 10)}… {share.expiresAt ? `until ${shortStamp(share.expiresAt)}` : ""}</span>
              <button onClick={async () => { await revokeShare({ data: { id: share.id } }); await client.invalidateQueries({ queryKey: ["file", id] }); }}>Revoke</button>
            </div>
          ))}
          <Field label="Replace with a new version">
            <input type="file" onChange={async (event) => {
              const next = event.target.files?.[0];
              if (!next) return;
              try {
                await uploadInChunks(next, { replaceId: id });
                toast.success("New version saved.");
                await client.invalidateQueries({ queryKey: ["file", id] });
              } catch (error) {
                toast.error(errText(error));
              }
            }} />
          </Field>
        </Card>
      </div>
    </Page>
  );
}
