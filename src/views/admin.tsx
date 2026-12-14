import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Field, Input, Page } from "@/components/ui";
import { bytes, errText, ROLE_LABEL, ROLES, shortStamp } from "@/lib/workspace/format";
import { RESOURCES, RESOURCE_LABEL, SCOPE_LABEL, scopeOf } from "@/lib/workspace/permissions";
import { createBackup, loadAudit, loadBackups, loadHealth, loadSettings, loadStorage, restoreBackup, saveSettings } from "@/server/fns";

export function SettingsPage() {
  const client = useQueryClient();
  const settings = useQuery({ queryKey: ["settings"], queryFn: () => loadSettings() });
  const data = settings.data;
  if (!data) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  return (
    <Page title="General settings" lede="Workspace name, storage quota, and how many backups to keep.">
      <Card>
        <form className="grid max-w-lg gap-3" onSubmit={async (event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          try {
            await saveSettings({ data: { name: String(form.get("name")), quotaGb: Number(form.get("quota")), retention: Number(form.get("retention")) } });
            toast.success("Settings saved.");
            await client.invalidateQueries({ queryKey: ["settings"] });
          } catch (error) {
            toast.error(errText(error));
          }
        }}>
          <Field label="Workspace name"><Input name="name" defaultValue={data.name} /></Field>
          <Field label="Storage quota (GB)"><Input name="quota" type="number" min={1} max={200} defaultValue={Math.round(data.quotaBytes / (1024 * 1024 * 1024))} /></Field>
          <Field label="Backup retention"><Input name="retention" type="number" min={1} max={90} defaultValue={data.retention} /></Field>
          <p className="text-xs text-muted">GitHub {data.githubOn ? "token stored" : "not connected"} · webhook {data.webhookOn ? "secret stored" : "not set"}</p>
          <Button type="submit">Save</Button>
        </form>
      </Card>
    </Page>
  );
}

export function StoragePage() {
  const storage = useQuery({ queryKey: ["storage"], queryFn: () => loadStorage() });
  const data = storage.data;
  if (storage.isError) return <Empty title="Storage report unavailable" body={errText(storage.error)} />;
  if (!data) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  const ratio = data.quotaBytes ? data.usedBytes / data.quotaBytes : 0;
  return (
    <Page title="Storage" lede="Usage of files kept with the workspace.">
      {ratio > 0.85 ? <p className="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">Storage is above 85%. Raise the quota or empty trash.</p> : null}
      <div className="grid gap-3 md:grid-cols-3">
        <Card><p className="text-xs text-muted">Used</p><p className="text-xl font-semibold">{bytes(data.usedBytes)}</p><p className="text-xs text-muted">of {bytes(data.quotaBytes)} · {data.fileCount} files</p></Card>
        <Card><p className="text-xs text-muted">Trash</p><p className="text-xl font-semibold">{bytes(data.trashBytes)}</p><p className="text-xs text-muted">{data.trashCount} files</p></Card>
      </div>
      <Card>
        {data.byProject.map((row) => <p key={row.name} className="flex justify-between py-1 text-sm"><span>{row.name}</span><span>{row.files} · {bytes(row.bytes)}</span></p>)}
      </Card>
    </Page>
  );
}

export function HealthPage() {
  const health = useQuery({ queryKey: ["health"], queryFn: () => loadHealth(), refetchInterval: 15000 });
  const data = health.data;
  if (health.isError) return <Empty title="Health check failed" body={errText(health.error)} />;
  if (!data) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  return (
    <Page title="Server health" lede="Database reachability, storage, and who is active. Chat uses server-sent events with polling if the stream drops. History remains after a restart when Postgres and the data directory are configured.">
      <div className="grid gap-3 md:grid-cols-3">
        <Card><p className="text-xs text-muted">Database</p><p className="text-xl font-semibold">{data.ok ? "Responding" : "Down"}</p><p className="text-xs text-muted">{data.dbMs} ms</p></Card>
        <Card><p className="text-xs text-muted">Active members</p><p className="text-xl font-semibold">{data.online}</p><p className="text-xs text-muted">of {data.members} recently seen</p></Card>
        <Card><p className="text-xs text-muted">Storage</p><p className="text-xl font-semibold">{bytes(data.usedBytes)}</p><p className="text-xs text-muted">{data.lowStorage ? "Running low" : "Within quota"} · {data.storageDriver} · {data.database}</p></Card>
      </div>
      <p className="text-xs text-muted">Checked {shortStamp(data.checkedAt)}. This view does not show CPU or disk from the host; those stay on the machine running the app.</p>
    </Page>
  );
}

export function AuditPage() {
  const audit = useQuery({ queryKey: ["audit"], queryFn: () => loadAudit() });
  return (
    <Page title="Security and audit" lede="Administrative and workspace actions. Message deletions stay in the conversation as removed entries.">
      {(audit.data ?? []).length === 0 ? <Empty title="No audit entries" body="Actions such as setup, backups, and project changes are recorded here." /> : (
        <Card>
          {(audit.data ?? []).map((row) => (
            <p key={row.id} className="border-t border-line py-2 text-sm first:border-0"><span className="font-medium">{row.actor}</span> {row.action} · {row.detail} <span className="text-xs text-muted">{shortStamp(row.createdAt)}</span></p>
          ))}
        </Card>
      )}
    </Page>
  );
}

export function BackupsPage() {
  const client = useQueryClient();
  const backups = useQuery({ queryKey: ["backups"], queryFn: () => loadBackups() });
  const settings = useQuery({ queryKey: ["settings"], queryFn: () => loadSettings() });
  const [note, setNote] = useState("");
  const [confirm, setConfirm] = useState("");
  return (
    <Page title="Backups" lede="Archives are written outside the database, under the data directory, and include file bytes. Restore checks checksums and takes a safety snapshot first.">
      <Card>
        <form className="flex flex-wrap gap-2" onSubmit={async (event) => {
          event.preventDefault();
          try {
            await createBackup({ data: { note } });
            setNote("");
            toast.success("Backup saved.");
            await client.invalidateQueries({ queryKey: ["backups"] });
          } catch (error) {
            toast.error(errText(error));
          }
        }}>
          <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Note" />
          <Button type="submit">Create backup</Button>
        </form>
      </Card>
      {(backups.data ?? []).map((backup) => (
        <Card key={backup.id}>
          <p className="font-medium">{backup.note || "Snapshot"}</p>
          <p className="text-xs text-muted">{backup.actor} · {shortStamp(backup.createdAt)} · {bytes(backup.sizeBytes)} · {backup.location}{backup.checksum ? ` · ${backup.checksum.slice(0, 12)}` : ""}</p>
          <form className="mt-2 flex flex-wrap gap-2" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await restoreBackup({ data: { id: backup.id, confirm } });
              toast.success("Restore finished.");
              await client.invalidateQueries();
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Input value={confirm} onChange={(event) => setConfirm(event.target.value)} placeholder={`Type ${settings.data?.name ?? "workspace name"}`} />
            <Button type="submit" variant="outline">Restore</Button>
          </form>
        </Card>
      ))}
    </Page>
  );
}

export function RolesPage() {
  const [role, setRole] = useState("admin");
  return (
    <Page title="Roles and permissions" lede="One table decides who can create, read, update and delete each kind of record. The server checks it on every change.">
      <div className="flex gap-2 overflow-x-auto">
        {ROLES.map((r) => (
          <button key={r} className={`h-10 shrink-0 rounded-full px-4 text-sm ${role === r ? "pin-btn-primary font-semibold" : "bg-surface ring-1 ring-line"}`} onClick={() => setRole(r)}>{ROLE_LABEL[r]}</button>
        ))}
      </div>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[520px] text-sm">
          <thead>
            <tr className="border-b border-line text-left text-muted">
              <th className="px-4 py-3 font-medium">Record</th>
              {(["create", "read", "update", "delete"] as const).map((a) => <th key={a} className="px-3 py-3 font-medium capitalize">{a}</th>)}
            </tr>
          </thead>
          <tbody>
            {RESOURCES.map((res) => (
              <tr key={res} className="border-b border-line/60 last:border-0">
                <td className="px-4 py-2.5 font-medium">{RESOURCE_LABEL[res]}</td>
                {(["create", "read", "update", "delete"] as const).map((a) => {
                  const scope = res === "member" && a === "delete" && role !== "super_admin" ? "none" : scopeOf(role, res, a);
                  return <td key={a} className="px-3 py-2.5"><Badge tone={scope === "none" ? "neutral" : "accent"}>{SCOPE_LABEL[scope]}</Badge></td>;
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
      <p className="text-xs text-muted">"Own projects" means projects the person belongs to. "Own items" means records they created. Administrators see every project.</p>
    </Page>
  );
}
