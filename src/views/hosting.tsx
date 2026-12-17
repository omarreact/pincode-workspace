import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Database, FileText, Folder, Globe, HardDrive, Mail, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Field, Input, Page, Select } from "@/components/ui";
import { errText } from "@/lib/workspace/format";
import { hostingCall, hostingOverview, installWordPress, listHostingAccess, myHostingAccess, setHostingAccess } from "@/server/fns";

type Row = Record<string, unknown>;
const text = (v: unknown) => (v === undefined || v === null ? "" : String(v));
const TABS = [
  ["overview", "Overview"],
  ["domains", "Domains"],
  ["databases", "Databases"],
  ["email", "Email"],
  ["ftp", "FTP"],
  ["files", "Files"],
  ["cron", "Cron jobs"],
  ["redirects", "Redirects"],
  ["backups", "Backups"],
  ["wordpress", "WordPress"],
  ["access", "Who can use this"],
] as const;
type Tab = (typeof TABS)[number][0];

async function call(op: string, params?: Record<string, string>, confirm?: boolean): Promise<unknown> {
  return JSON.parse(await hostingCall({ data: { op, params, confirm } })) as unknown;
}
function useList(op: string, enabled = true) {
  return useQuery({ queryKey: ["hosting", op], queryFn: async () => ((await call(op)) as Row[] | null) ?? [], enabled, retry: false });
}

export function HostingPage() {
  const me = useQuery({ queryKey: ["hosting-me"], queryFn: () => myHostingAccess() });
  const [tab, setTab] = useState<Tab>("overview");
  if (me.isPending) return <Page title="Hosting"><div className="h-24 animate-pulse rounded-md bg-surface-2" /></Page>;
  const level = me.data?.level ?? "none";
  if (level === "none") return <Page title="Hosting"><Empty title="No access yet" body="A Super Admin can give you access to the hosting account from this page." /></Page>;
  const canManage = level === "manage";
  const tabs = TABS.filter(([id]) => id !== "access" || me.data?.superAdmin);
  return (
    <Page title="Hosting" lede={canManage ? "Run your cPanel hosting from here." : "You can look at the hosting account but not change it."}>
      <div className="-mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {tabs.map(([id, label]) => (
          <button key={id} type="button" onClick={() => setTab(id)} className={`shrink-0 cursor-pointer rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${tab === id ? "bg-ink text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}>{label}</button>
        ))}
      </div>
      {tab === "overview" ? <Overview go={setTab} /> : null}
      {tab === "domains" ? <Domains canManage={canManage} /> : null}
      {tab === "databases" ? <Databases canManage={canManage} /> : null}
      {tab === "email" ? <Email canManage={canManage} /> : null}
      {tab === "ftp" ? <Ftp canManage={canManage} /> : null}
      {tab === "files" ? <Files canManage={canManage} /> : null}
      {tab === "cron" ? <Cron canManage={canManage} /> : null}
      {tab === "redirects" ? <Redirects canManage={canManage} /> : null}
      {tab === "backups" ? <Backups canManage={canManage} /> : null}
      {tab === "wordpress" ? <WordPress canManage={canManage} /> : null}
      {tab === "access" ? <Access /> : null}
    </Page>
  );
}

function Problem({ error }: { error: unknown }) {
  const message = errText(error);
  return <Empty title="Could not load this" body={/Integrations/.test(message) ? message : `${message} If cPanel is not connected yet, save its host, username and API token on the Integrations page and press Test.`} />;
}

function Tile({ icon: Icon, label, value, onClick }: { icon: typeof Globe; label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="cursor-pointer rounded-2xl border border-line bg-surface p-4 text-left transition-colors hover:bg-surface-2">
      <span className="grid size-9 place-items-center rounded-full bg-accent-soft text-accent-ink"><Icon className="size-4" aria-hidden /></span>
      <span className="mt-3 block text-2xl font-semibold">{value}</span>
      <span className="text-sm text-muted">{label}</span>
    </button>
  );
}

function Overview({ go }: { go: (t: Tab) => void }) {
  const data = useQuery({ queryKey: ["hosting", "overview"], queryFn: () => hostingOverview(), retry: false });
  const mails = useList("mail.list");
  if (data.isPending) return <div className="h-32 animate-pulse rounded-md bg-surface-2" />;
  if (data.isError) return <Problem error={data.error} />;
  const h = data.data;
  const pct = h.diskUsedMb !== null && h.diskLimitMb ? Math.min(100, Math.round((h.diskUsedMb / h.diskLimitMb) * 100)) : null;
  return (
    <div className="space-y-4">
      <Card>
        <p className="text-sm text-muted">Account</p>
        <p className="text-lg font-semibold">{h.account} <span className="text-sm font-normal text-muted">· {h.mainDomain}</span></p>
        {h.diskUsedMb !== null ? (
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs text-muted"><span>Disk space</span><span>{h.diskUsedMb} MB{h.diskLimitMb ? ` of ${h.diskLimitMb} MB` : " used"}</span></div>
            {pct !== null ? <div className="h-2 overflow-hidden rounded-full bg-surface-2"><div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} /></div> : null}
          </div>
        ) : null}
      </Card>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile icon={Globe} label="Domains and sub-domains" value={String(h.sites.length)} onClick={() => go("domains")} />
        <Tile icon={Database} label="Databases" value={String(h.databases.length)} onClick={() => go("databases")} />
        <Tile icon={Mail} label="Email accounts" value={mails.data ? String(mails.data.length) : "…"} onClick={() => go("email")} />
        <Tile icon={HardDrive} label="Files" value="Open" onClick={() => go("files")} />
      </div>
    </div>
  );
}

type FieldDef = { name: string; label: string; type?: string; placeholder?: string; options?: string[]; value?: string };

function AddForm({ title, fields, onSubmit, button = "Add" }: { title: string; fields: FieldDef[]; onSubmit: (values: Record<string, string>) => Promise<void>; button?: string }) {
  const [values, setValues] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.name, f.value ?? f.options?.[0] ?? ""])));
  const [busy, setBusy] = useState(false);
  return (
    <form
      className="mb-4 grid gap-3 rounded-2xl bg-surface-2/70 p-3 sm:grid-cols-2 lg:grid-cols-3"
      onSubmit={async (event) => {
        event.preventDefault();
        setBusy(true);
        try {
          await onSubmit(values);
          setValues(Object.fromEntries(fields.map((f) => [f.name, f.value ?? f.options?.[0] ?? ""])));
        } catch (error) {
          toast.error(errText(error));
        } finally {
          setBusy(false);
        }
      }}
    >
      <p className="text-sm font-semibold sm:col-span-2 lg:col-span-3">{title}</p>
      {fields.map((f) => (
        <Field key={f.name} label={f.label}>
          {f.options ? (
            <Select value={values[f.name]} onChange={(e) => setValues((s) => ({ ...s, [f.name]: e.target.value }))}>{f.options.map((o) => <option key={o} value={o}>{o}</option>)}</Select>
          ) : (
            <Input type={f.type ?? "text"} value={values[f.name]} placeholder={f.placeholder} autoComplete="off" onChange={(e) => setValues((s) => ({ ...s, [f.name]: e.target.value }))} required />
          )}
        </Field>
      ))}
      <div className="flex items-end"><Button type="submit" disabled={busy}><Plus className="mr-1 size-4" aria-hidden />{busy ? "Working…" : button}</Button></div>
    </form>
  );
}

function RowLine({ main, sub, onDelete, canManage, confirmText }: { main: string; sub?: string; onDelete?: () => Promise<void>; canManage: boolean; confirmText?: string }) {
  const [busy, setBusy] = useState(false);
  return (
    <div className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-sm first:border-t-0">
      <div className="min-w-0"><p className="truncate font-medium">{main}</p>{sub ? <p className="truncate text-xs text-muted">{sub}</p> : null}</div>
      {onDelete && canManage ? (
        <button type="button" disabled={busy} aria-label={`Delete ${main}`} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-danger hover:bg-surface-2 disabled:opacity-50" onClick={async () => {
          if (!window.confirm(confirmText ?? `Delete ${main}? This cannot be undone.`)) return;
          setBusy(true);
          try { await onDelete(); } catch (error) { toast.error(errText(error)); } finally { setBusy(false); }
        }}><Trash2 className="size-4" aria-hidden /></button>
      ) : null}
    </div>
  );
}

function useRefresh() {
  const client = useQueryClient();
  return () => client.invalidateQueries({ queryKey: ["hosting"] });
}

function List({ q, empty, children }: { q: ReturnType<typeof useList>; empty: string; children: (rows: Row[]) => React.ReactNode }) {
  if (q.isPending) return <div className="h-16 animate-pulse rounded-md bg-surface-2" />;
  if (q.isError) return <Problem error={q.error} />;
  return q.data.length ? <>{children(q.data)}</> : <p className="text-sm text-muted">{empty}</p>;
}

function Domains({ canManage }: { canManage: boolean }) {
  const data = useQuery({ queryKey: ["hosting", "overview"], queryFn: () => hostingOverview(), retry: false });
  const refresh = useRefresh();
  if (data.isPending) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  if (data.isError) return <Problem error={data.error} />;
  const roots = data.data.sites.filter((s) => s.kind !== "sub").map((s) => s.domain);
  return (
    <Card>
      {canManage ? <AddForm title="New sub-domain" button="Create" fields={[{ name: "label", label: "Name", placeholder: "shop" }, { name: "root", label: "Domain", options: roots }]} onSubmit={async (v) => { const label = v.label.trim().toLowerCase(); await call("sub.add", { domain: label, rootdomain: v.root, dir: `${label}.${v.root}` }); toast.success(`${label}.${v.root} created`); await refresh(); }} /> : null}
      {data.data.sites.map((s) => (
        <RowLine key={s.domain} main={s.domain} sub={`${s.kind} · ${s.root}`} canManage={canManage && s.kind === "sub"} onDelete={async () => { await call("sub.del", { domain: s.domain }, true); await refresh(); }} confirmText={`Remove the sub-domain ${s.domain}? Its files stay on the server, but the address stops working.`} />
      ))}
    </Card>
  );
}

function Databases({ canManage }: { canManage: boolean }) {
  const dbs = useList("db.list");
  const users = useList("dbuser.list");
  const refresh = useRefresh();
  const dbNames = (dbs.data ?? []).map((d) => text(d.database));
  const userNames = (users.data ?? []).map((u) => text(u.user));
  return (
    <div className="space-y-4">
      <Card>
        <h2 className="mb-3 text-lg">Databases</h2>
        {canManage ? <AddForm title="New database" fields={[{ name: "name", label: "Name", placeholder: "shop" }]} onSubmit={async (v) => { await call("db.add", { name: v.name.trim() }); await refresh(); }} /> : null}
        <List q={dbs} empty="No databases yet.">{(rows) => rows.map((d) => <RowLine key={text(d.database)} main={text(d.database)} sub={Array.isArray(d.users) && d.users.length ? `Users: ${(d.users as unknown[]).join(", ")}` : "No user attached"} canManage={canManage} onDelete={async () => { await call("db.del", { name: text(d.database) }, true); await refresh(); }} confirmText={`Delete the database ${text(d.database)} and everything in it? This cannot be undone.`} />)}</List>
      </Card>
      <Card>
        <h2 className="mb-3 text-lg">Database users</h2>
        {canManage ? <AddForm title="New database user" fields={[{ name: "name", label: "Name (with the account prefix)" }, { name: "password", label: "Password", type: "password" }]} onSubmit={async (v) => { await call("dbuser.add", { name: v.name.trim(), password: v.password }); await refresh(); }} /> : null}
        {canManage && dbNames.length && userNames.length ? <AddForm title="Give a user full access to a database" button="Give access" fields={[{ name: "user", label: "User", options: userNames }, { name: "database", label: "Database", options: dbNames }]} onSubmit={async (v) => { await call("db.grant", { user: v.user, database: v.database }); toast.success("Access given"); await refresh(); }} /> : null}
        <List q={users} empty="No database users yet.">{(rows) => rows.map((u) => <RowLine key={text(u.user)} main={text(u.user)} sub={Array.isArray(u.databases) && u.databases.length ? `Databases: ${(u.databases as unknown[]).join(", ")}` : undefined} canManage={canManage} onDelete={async () => { await call("dbuser.del", { name: text(u.user) }, true); await refresh(); }} />)}</List>
      </Card>
    </div>
  );
}

function Email({ canManage }: { canManage: boolean }) {
  const list = useList("mail.list");
  const domains = useQuery({ queryKey: ["hosting", "overview"], queryFn: () => hostingOverview(), retry: false });
  const refresh = useRefresh();
  const roots = (domains.data?.sites ?? []).map((s) => s.domain);
  return (
    <Card>
      {canManage && roots.length ? <AddForm title="New email account" fields={[{ name: "user", label: "Name", placeholder: "info" }, { name: "domain", label: "Domain", options: roots }, { name: "password", label: "Password", type: "password" }, { name: "quota", label: "Space (MB, 0 for unlimited)", value: "1024" }]} onSubmit={async (v) => { await call("mail.add", { email: v.user.trim().toLowerCase(), domain: v.domain, password: v.password, quota: v.quota }); await refresh(); }} /> : null}
      <List q={list} empty="No email accounts yet.">{(rows) => rows.map((m) => <RowLine key={text(m.email)} main={text(m.email)} sub={text(m.humandiskused) ? `${text(m.humandiskused)} used` : undefined} canManage={canManage} onDelete={async () => { await call("mail.del", { email: text(m.user) || text(m.email).split("@")[0], domain: text(m.domain) || text(m.email).split("@")[1] }, true); await refresh(); }} confirmText={`Delete ${text(m.email)} and all its mail? This cannot be undone.`} />)}</List>
    </Card>
  );
}

function Ftp({ canManage }: { canManage: boolean }) {
  const list = useList("ftp.list");
  const refresh = useRefresh();
  return (
    <Card>
      {canManage ? <AddForm title="New FTP account" fields={[{ name: "user", label: "Name" }, { name: "pass", label: "Password", type: "password" }, { name: "homedir", label: "Folder", placeholder: "public_html" }, { name: "quota", label: "Space (MB, 0 for unlimited)", value: "0" }]} onSubmit={async (v) => { await call("ftp.add", { user: v.user.trim(), pass: v.pass, homedir: v.homedir.trim(), quota: v.quota }); await refresh(); }} /> : null}
      <List q={list} empty="No FTP accounts yet.">{(rows) => rows.map((f) => <RowLine key={text(f.user)} main={text(f.user)} sub={text(f.homedir)} canManage={canManage && text(f.type) !== "main"} onDelete={async () => { await call("ftp.del", { user: text(f.user) }, true); await refresh(); }} />)}</List>
    </Card>
  );
}

function Cron({ canManage }: { canManage: boolean }) {
  const list = useList("cron.list");
  const refresh = useRefresh();
  return (
    <Card>
      {canManage ? <AddForm title="New scheduled job" fields={[{ name: "command", label: "Command" }, { name: "minute", label: "Minute", value: "0" }, { name: "hour", label: "Hour", value: "*" }, { name: "day", label: "Day", value: "*" }, { name: "month", label: "Month", value: "*" }, { name: "weekday", label: "Weekday", value: "*" }]} onSubmit={async (v) => { await call("cron.add", v); await refresh(); }} /> : null}
      <List q={list} empty="No scheduled jobs.">{(rows) => rows.filter((r) => text(r.command)).map((r) => <RowLine key={text(r.linekey) || text(r.command)} main={text(r.command)} sub={`${text(r.minute)} ${text(r.hour)} ${text(r.day)} ${text(r.month)} ${text(r.weekday)}`} canManage={canManage} onDelete={async () => { await call("cron.del", { linekey: text(r.linekey) }, true); await refresh(); }} />)}</List>
    </Card>
  );
}

function Redirects({ canManage }: { canManage: boolean }) {
  const list = useList("redir.list");
  const domains = useQuery({ queryKey: ["hosting", "overview"], queryFn: () => hostingOverview(), retry: false });
  const refresh = useRefresh();
  const roots = (domains.data?.sites ?? []).map((s) => s.domain);
  return (
    <Card>
      {canManage && roots.length ? <AddForm title="New permanent redirect" fields={[{ name: "domain", label: "From domain", options: roots }, { name: "src", label: "From path", placeholder: "/old-page" }, { name: "redirect", label: "To address", placeholder: "https://example.com/new-page" }]} onSubmit={async (v) => { await call("redir.add", { domain: v.domain, src: v.src.trim(), redirect: v.redirect.trim() }); await refresh(); }} /> : null}
      <List q={list} empty="No redirects.">{(rows) => rows.map((r, i) => <RowLine key={`${text(r.domain)}${text(r.source)}${i}`} main={`${text(r.domain)}${text(r.source)}`} sub={`→ ${text(r.destination)}`} canManage={canManage} onDelete={async () => { await call("redir.del", { domain: text(r.domain), docroot: text(r.docroot), src: text(r.source) }, true); await refresh(); }} />)}</List>
    </Card>
  );
}

function Backups({ canManage }: { canManage: boolean }) {
  const list = useList("backup.list");
  const refresh = useRefresh();
  const [busy, setBusy] = useState(false);
  return (
    <Card>
      {canManage ? (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <Button disabled={busy} onClick={async () => { setBusy(true); try { await call("backup.run"); toast.success("Backup started. It appears here when cPanel finishes."); await refresh(); } catch (error) { toast.error(errText(error)); } finally { setBusy(false); } }}>{busy ? "Starting…" : "Back up the whole account now"}</Button>
          <p className="text-xs text-muted">The backup is saved in the account's home folder.</p>
        </div>
      ) : null}
      <List q={list} empty="No backups yet.">{(rows) => rows.map((b, i) => <RowLine key={text(b.file) || i} main={text(b.file)} sub={text(b.status)} canManage={false} />)}</List>
    </Card>
  );
}

function Files({ canManage }: { canManage: boolean }) {
  const [dir, setDir] = useState("public_html");
  const [open, setOpen] = useState<{ name: string; content: string } | null>(null);
  const refresh = useRefresh();
  const list = useQuery({ queryKey: ["hosting", "files", dir], queryFn: async () => (((await call("files.list", { dir })) as Row[] | null) ?? []), retry: false });
  const up = () => setDir((d) => (d.includes("/") ? d.slice(0, d.lastIndexOf("/")) : d));
  if (open) {
    return (
      <Card>
        <p className="mb-2 text-sm font-semibold">{dir}/{open.name}</p>
        <textarea className="h-96 w-full rounded-md border border-line bg-surface p-3 font-mono text-xs" value={open.content} readOnly={!canManage} onChange={(e) => setOpen({ ...open, content: e.target.value })} />
        <div className="mt-3 flex gap-2">
          {canManage ? <Button onClick={async () => { try { await call("files.write", { dir, file: open.name, content: open.content }); toast.success("Saved"); setOpen(null); } catch (error) { toast.error(errText(error)); } }}>Save</Button> : null}
          <Button type="button" variant="outline" onClick={() => setOpen(null)}>Close</Button>
        </div>
      </Card>
    );
  }
  return (
    <Card>
      <div className="mb-3 flex items-center gap-2 text-sm">
        <button type="button" onClick={up} aria-label="Up one folder" className="grid size-8 cursor-pointer place-items-center rounded-full hover:bg-surface-2"><ArrowLeft className="size-4" /></button>
        <span className="min-w-0 flex-1 truncate font-medium">{dir}</span>
      </div>
      {canManage ? <AddForm title="New folder" button="Create" fields={[{ name: "name", label: "Name" }]} onSubmit={async (v) => { await call("files.mkdir", { path: dir, name: v.name.trim() }); await refresh(); }} /> : null}
      {list.isPending ? <div className="h-16 animate-pulse rounded-md bg-surface-2" /> : list.isError ? <Problem error={list.error} /> : list.data.length ? list.data.map((f) => {
        const isDir = text(f.type) === "dir";
        const name = text(f.file);
        return (
          <div key={name} className="flex items-center gap-2 border-t border-line py-2 text-sm first:border-t-0">
            <button type="button" className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 text-left" onClick={async () => {
              if (isDir) { setDir(`${dir}/${name}`); return; }
              try { const res = (await call("files.read", { dir, file: name })) as { content?: string }; setOpen({ name, content: res.content ?? "" }); } catch (error) { toast.error(errText(error)); }
            }}>
              {isDir ? <Folder className="size-4 shrink-0 text-accent-ink" aria-hidden /> : <FileText className="size-4 shrink-0 text-muted" aria-hidden />}
              <span className="truncate">{name}</span>
              {!isDir ? <span className="ml-auto text-xs text-muted">{text(f.humansize)}</span> : null}
            </button>
            {canManage ? <button type="button" aria-label={`Move ${name} to trash`} className="grid size-8 shrink-0 cursor-pointer place-items-center rounded-full text-danger hover:bg-surface-2" onClick={async () => {
              if (!window.confirm(`Move ${name} to the hosting trash?`)) return;
              try { await call("files.trash", { sourcefiles: `${dir}/${name}` }, true); await refresh(); } catch (error) { toast.error(errText(error)); }
            }}><Trash2 className="size-4" aria-hidden /></button> : null}
          </div>
        );
      }) : <p className="text-sm text-muted">This folder is empty.</p>}
    </Card>
  );
}

type Done = { url: string; docroot: string; dbName: string; dbUser: string; dbPassword: string };
function WordPress({ canManage }: { canManage: boolean }) {
  const data = useQuery({ queryKey: ["hosting", "overview"], queryFn: () => hostingOverview(), retry: false });
  const refresh = useRefresh();
  const [label, setLabel] = useState("");
  const [root, setRoot] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [useSoft, setUseSoft] = useState(true);
  if (data.isPending) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  if (data.isError) return <Problem error={data.error} />;
  if (!canManage) return <Empty title="View only" body="You need manage access to install WordPress." />;
  const domains = data.data.sites.filter((s) => s.kind !== "sub");
  const rootDomain = root || domains[0]?.domain || "";
  return (
    <Card>
      <h2 className="mb-3 text-lg">Install WordPress on a new sub-domain</h2>
      <form className="grid gap-3 md:grid-cols-[1fr_1fr_auto] md:items-end" onSubmit={async (event) => {
        event.preventDefault();
        const target = `${label.trim().toLowerCase()}.${rootDomain}`;
        if (!window.confirm(`Install a new WordPress at ${target}? This creates a sub-domain, a database and a database user. Nothing existing is changed.`)) return;
        setBusy(true); setDone(null);
        try { setDone(await installWordPress({ data: { label, rootDomain, useSoftaculous: useSoft } })); setLabel(""); await refresh(); } catch (error) { toast.error(errText(error)); } finally { setBusy(false); }
      }}>
        <Field label="Sub-domain name"><Input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="client1" required pattern="[a-zA-Z0-9]([a-zA-Z0-9\-]*[a-zA-Z0-9])?" /></Field>
        <Field label="Domain"><Select value={rootDomain} onChange={(e) => setRoot(e.target.value)}>{domains.map((d) => <option key={d.domain} value={d.domain}>{d.domain}</option>)}</Select></Field>
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={useSoft} onChange={(e) => setUseSoft(e.target.checked)} />
          Prefer Softaculous (SSH)
        </label>
        <Button type="submit" disabled={busy || !label || !rootDomain}>{busy ? "Installing…" : "Install WordPress"}</Button>
      </form>
      <p className="mt-2 text-xs text-muted">Prefer Softaculous when an SSH key is connected (faster, host-managed). Otherwise downloads the official WordPress, checks its checksum, creates the database and writes the settings file. You finish the site title and admin account in the browser.</p>
      {done ? (
        <div className="mt-4 rounded-md border border-line bg-surface-2 p-3 text-sm">
          <p className="font-semibold">WordPress files are ready.</p>
          <p className="mt-1"><a className="text-accent" href={`${done.url}wp-admin/install.php`} target="_blank" rel="noreferrer">Open {done.url} to finish setup</a></p>
          <p className="mt-2 text-xs text-muted">Database {done.dbName} · user {done.dbUser}. The password is already in the site's settings file.</p>
        </div>
      ) : null}
    </Card>
  );
}

function Access() {
  const list = useQuery({ queryKey: ["hosting-access"], queryFn: () => listHostingAccess() });
  const client = useQueryClient();
  if (list.isPending) return <div className="h-24 animate-pulse rounded-md bg-surface-2" />;
  if (list.isError) return <Problem error={list.error} />;
  return (
    <Card>
      <p className="mb-3 text-sm text-muted">Super Admins always have full control. For everyone else choose: no access, view only, or manage (create and change things, with a confirmation before anything is deleted). Every change is recorded in the audit log.</p>
      {list.data.map((m) => (
        <div key={m.userId} className="flex items-center justify-between gap-3 border-t border-line py-2.5 text-sm first:border-t-0">
          <div className="min-w-0"><p className="truncate font-medium">{m.name}</p><p className="truncate text-xs text-muted">{m.email}</p></div>
          {m.locked ? <Badge tone="ok">Full control</Badge> : (
            <Select className="w-40" value={m.level} onChange={async (e) => {
              try { await setHostingAccess({ data: { userId: m.userId, level: e.target.value as "none" | "view" | "manage" } }); await client.invalidateQueries({ queryKey: ["hosting-access"] }); toast.success(`Updated ${m.name}`); } catch (error) { toast.error(errText(error)); }
            }}>
              <option value="none">No access</option>
              <option value="view">View only</option>
              <option value="manage">Manage</option>
            </Select>
          )}
        </div>
      ))}
    </Card>
  );
}
