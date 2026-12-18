import AdvancedCpanelTools from "@/components/infra/cpanel/AdvancedCpanelTools";

import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, Database, Folder, FolderOpen, HardDrive, Loader2,
  LockKeyhole, RefreshCw, Server, ShieldAlert, ShieldCheck, Trash2, Users } from "lucide-react";
import type { CpanelInventory, CpanelSection } from "@/server/infra/cpanel/service";

type Entry = { name: string; type: string; size: number; modified: string | null };
type Listing = { path: string; entries: Entry[]; truncated: boolean };
type View = "overview" | "files" | "operations" | "advanced";
const surface = "rounded-2xl border border-[#305746] bg-[#15251d] p-4 shadow-lg sm:p-6";
const control = "min-h-11 w-full rounded-xl border border-[#456c55] bg-[#0e1c16] px-3 py-2.5 text-base text-white outline-none focus:border-emerald-400";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#42694f] bg-[#1e4130] px-4 py-2 text-sm font-semibold text-[#e8f9ee] hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-40";
const categories: { id: keyof CpanelInventory["sections"]; name: string; icon: typeof Server }[] = [
  { id: "domains", name: "Domains", icon: Server },
  { id: "domainDetails", name: "Document roots", icon: FolderOpen },
  { id: "databases", name: "Databases", icon: Database },
  { id: "databaseUsers", name: "Database users", icon: Users },
  { id: "ftp", name: "FTP accounts", icon: Folder },
  { id: "email", name: "Email accounts", icon: Users },
  { id: "sslHosts", name: "SSL certificates", icon: ShieldCheck },
  { id: "usage", name: "Server resource usage", icon: HardDrive },
  { id: "backups", name: "Full-account backups", icon: ShieldCheck },
  { id: "backupProgress", name: "Backup progress", icon: RefreshCw },
];

function dataRows(value: unknown): Record<string, unknown>[] {
  if (Array.isArray(value)) return value.slice(0, 250).map(item =>
    item && typeof item === "object" ? item as Record<string, unknown> : { value: item });
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    if (Array.isArray(record.domains)) return dataRows(record.domains);
    return Object.entries(record).map(([name, item]) => ({ name, value: item }));
  }
  return value === null ? [] : [{ value }];
}
function display(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}
function InventoryCard({ title, section, Icon }: { title: string; section: CpanelSection; Icon: typeof Server }) {
  const rows = dataRows(section.data);
  return <section className={surface+" min-w-0"} aria-label={title}>
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="flex items-center gap-2 text-lg font-semibold"><Icon size={19} className="text-emerald-300"/>{title}</h2>
      <span className="text-xs text-[#a7c8b2]">{section.error ? "Unavailable" : rows.length + " results"}</span>
    </div>
    {section.error && <p className="mt-4 text-sm text-amber-200" role="status">{section.error}</p>}
    {!section.error && !rows.length && <p className="mt-4 text-sm text-[#a6beae]">No records returned.</p>}
    <div className="mt-4 max-h-96 space-y-3 overflow-auto">
      {rows.map((row, index) => <div key={index} className="min-w-0 rounded-xl border border-[#304a3b] bg-[#0e1d17] p-3">
        {Object.entries(row).slice(0, 16).map(([key, value]) =>
          <div key={key} className="grid min-w-0 gap-1 border-b border-[#253c30] py-1.5 last:border-0 sm:grid-cols-[130px_1fr]">
            <span className="text-xs text-[#a4b9ab]">{key}</span>
            <span className="break-all font-mono text-xs text-[#e4f5e9]">{display(value)}</span>
          </div>)}
      </div>)}
    </div>
  </section>;
}

export default function CpanelConsole({ login }: { login: string }) {
  const [view, setView] = useState<View>("overview");
  const [inventory, setInventory] = useState<CpanelInventory | null>(null);
  const [listing, setListing] = useState<Listing | null>(null);
  const [root, setRoot] = useState("public_html");
  const [path, setPath] = useState("public_html");
  const [selectedFile, setSelectedFile] = useState("");
  const [busy, setBusy] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [error, setError] = useState("");
  const [fileError, setFileError] = useState("");
  const [action, setAction] = useState<"create_database" | "delete_database">("create_database");
  const [database, setDatabase] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [backupVerified, setBackupVerified] = useState(false);
  const [notice, setNotice] = useState("");

  const reload = useCallback(async () => {
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/infra/cpanel/inventory", { credentials: "same-origin", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Inventory unavailable");
      setInventory(data as CpanelInventory);
      if (data.roots?.length) setRoot((old: string) => data.roots.includes(old) ? old : data.roots[0]);
    } catch (e) { setError(e instanceof Error ? e.message : "Inventory unavailable"); }
    finally { setBusy(false); }
  }, []);

  const inspectFiles = useCallback(async (target: string) => {
    setFileBusy(true); setFileError(""); setListing(null);
    try {
      const response = await fetch("/api/infra/cpanel/files?" + new URLSearchParams({ path: target }),
        { credentials: "same-origin", cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "File listing unavailable");
      setListing(data as Listing);
      setPath(target);
    } catch (e) { setFileError(e instanceof Error ? e.message : "File listing unavailable"); }
    finally { setFileBusy(false); }
  }, []);

  useEffect(() => { void reload(); }, [reload]);
  const roots = inventory?.roots || ["public_html"];
  const expected = (action === "delete_database" ? "DELETE " : "CREATE ") + database;
  const writes = inventory?.writesEnabled === true;
  const destructive = inventory?.destructiveEnabled === true;

  async function performAction(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true); setError(""); setNotice("");
    try {
      const response = await fetch("/api/infra/cpanel/operations", {
        method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, database, confirmation, backupVerified }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "Operation unavailable");
      setNotice("Provider accepted the request. Refresh the inventory to verify its result.");
      setConfirmation(""); setDatabase(""); setBackupVerified(false);
      await reload();
    } catch (e) { setError(e instanceof Error ? e.message : "Operation unavailable"); }
    finally { setBusy(false); }
  }

  return <>
    <main className="min-w-0 rounded-2xl bg-[#101714] px-4 pb-20 pt-8 text-[#ecf9ef] sm:px-8">
      <div className="mx-auto max-w-7xl">
        <a href="/infra/hosting" className="mb-6 inline-flex items-center gap-2 text-sm text-emerald-300 hover:underline"><ArrowLeft size={16}/> Hosting & Deployments</a>
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-[.2em] text-emerald-300">Infrastructure / cPanel UAPI</p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">cPanel Hosting Console</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-[#a9beaf]">Private account inventory, website directory browser and explicitly gated database operations. No secret values are sent to the browser.</p>
          </div>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#315d43] px-4 py-2 text-xs text-emerald-200"><ShieldCheck size={16}/>{login}</span>
        </header>
        <div className="mt-6 flex flex-wrap items-center gap-3 rounded-xl border border-[#395d49] bg-[#14291c] p-4">
          <span className={"inline-flex items-center gap-2 text-sm font-semibold "+(inventory?.configured?"text-emerald-300":"text-amber-200")}>
            {inventory?.configured?<CheckCircle2 size={17}/>:<LockKeyhole size={17}/>}
            {inventory?.configured ? "Credentials configured · live access unverified" : "Server connection not configured"}
          </span>
          <span className="text-xs text-[#aac5ae]">{inventory?.account || "No linked account"} · Writes {writes?"enabled":"disabled"} · Destructive {destructive?"enabled":"disabled"}</span>
          <button className={button+" ml-auto"} type="button" disabled={busy} onClick={() => void reload()}>
            <RefreshCw size={16} className={busy?"animate-spin":""}/> Refresh
          </button>
        </div>
        <nav className="mt-6 flex flex-wrap gap-2" aria-label="Hosting modules">
          {([{id:"overview",label:"Account overview"},{id:"files",label:"Website files"},{id:"operations",label:"Database operations"},{id:"advanced",label:"Read / write tools"}] as const).map(tab =>
            <button key={tab.id} type="button" onClick={() => {setView(tab.id);setError("");}} aria-current={view===tab.id?"page":undefined}
              className={"min-h-11 rounded-xl px-4 py-2.5 text-sm font-semibold "+(view===tab.id?"bg-emerald-500 text-[#082b1a]":"border border-[#325443] bg-[#192d21] text-[#b5d1bd] hover:border-emerald-400")}>{tab.label}</button>)}
        </nav>
        {error&&<p role="alert" className="mt-5 rounded-xl border border-red-500/40 bg-red-950/40 p-4 text-sm text-red-200">{error}</p>}
        {notice&&<p role="status" className="mt-5 rounded-xl border border-emerald-500/40 p-4 text-sm text-emerald-200">{notice}</p>}

        {view==="overview"&&<section className="mt-6">
          {busy&&!inventory&&<p role="status" className="flex items-center gap-2 text-sm"><Loader2 size={17} className="animate-spin"/> Loading account inventory…</p>}
          {!inventory&&!busy&&<p className="text-sm text-amber-200">No inventory available.</p>}
          {inventory&&<>
            <p className="mb-4 text-xs text-[#98b5a4]">Last checked: {new Date(inventory.checkedAt).toLocaleString()}. Upstream read errors do not imply an empty account.</p>
            <div className="grid gap-4 lg:grid-cols-2">{categories.map(({id,name,icon})=>
              <InventoryCard key={id} title={name} section={inventory.sections[id]} Icon={icon}/>)}</div>
          </>}
        </section>}

        {view==="files"&&<section className={surface+" mt-6"}>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><HardDrive size={20} className="text-emerald-300"/> Website file explorer</h2>
          <p className="mt-2 text-sm text-[#a8bbae]">Metadata only. Directory access is limited to approved document roots; no file contents or credentials are exposed.</p>
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 text-sm text-[#bad2c2] sm:max-w-md">Document root
              <select className={control+" mt-2"} value={root}
                onChange={event=>{setRoot(event.target.value);setPath(event.target.value);setListing(null);}}>
                {roots.map(item=><option value={item} key={item}>{item}</option>)}
              </select>
            </label>
            <button type="button" className={button} disabled={fileBusy||!inventory?.configured} onClick={()=>void inspectFiles(root)}><FolderOpen size={17}/> Open root</button>
          </div>
          {listing&&<div className="mt-6">
            <div className="flex flex-wrap items-center gap-3">
              <code className="break-all text-xs text-emerald-300">{listing.path}</code>
              {path!==root&&<button className={button} onClick={()=>void inspectFiles(path.split("/").slice(0,-1).join("/"))}>Up one level</button>}
            </div>
            <ul className="mt-4 divide-y divide-[#355444] rounded-xl border border-[#355444]">
              {listing.entries.map((entry,index)=><li key={entry.name+"-"+index} className="flex min-w-0 flex-wrap items-center justify-between gap-2 p-3 text-sm">
                {entry.type==="dir"?<button type="button" className="flex min-w-0 items-center gap-3 text-left text-emerald-200 hover:underline"
                  onClick={()=>void inspectFiles(path+"/"+entry.name)}><Folder size={18}/><span className="break-all">{entry.name}</span></button>:
                  <span className="flex min-w-0 items-center gap-3"><HardDrive size={17} className="text-[#91b09c]"/><span className="break-all">{entry.name}</span></span>}
                <span className="flex items-center gap-2">
                  {entry.type!=="dir"&&<button type="button" className={button} onClick={()=>{
                    setSelectedFile(path+"/"+entry.name);setView("advanced");
                  }}>Read / edit</button>}
                  <span className="text-xs text-[#9cb2a2]">{entry.type} · {entry.size.toLocaleString()} bytes</span>
                </span>
              </li>)}
              {!listing.entries.length&&<li className="p-4 text-sm text-[#a6bfad]">Directory is empty.</li>}
            </ul>
            {listing.truncated&&<p className="mt-3 text-xs text-amber-200">Only the first 500 entries are shown.</p>}
          </div>}
          {fileBusy&&<p className="mt-4 flex items-center gap-2 text-sm"><Loader2 size={17} className="animate-spin"/> Listing files…</p>}
          {fileError&&<p role="alert" className="mt-4 text-sm text-amber-200">{fileError}</p>}
        </section>}

        {view==="operations"&&<section className={surface+" mt-6 max-w-3xl"}>
          <h2 className="flex items-center gap-2 text-lg font-semibold"><Database size={20} className="text-emerald-300"/> Database operations</h2>
          <p className="mt-3 text-sm leading-6 text-[#afc6b8]">Database create/delete operations require administrator login, verified application origin, exact-name confirmation and durable audit logging. Deletion additionally requires a separate destructive-action gate and external backup acknowledgement.</p>
          {(!writes||!inventory?.configured)&&<p className="mt-4 rounded-xl border border-amber-500/40 bg-amber-950/20 p-4 text-sm text-amber-200">
            Operations are disabled until server credentials, audit storage and the hosting write flag are configured and tested.
          </p>}
          <form className="mt-6 space-y-5" onSubmit={event=>void performAction(event)}>
            <label className="block text-sm text-[#b8d5c2]">Operation
              <select className={control+" mt-2"} value={action} onChange={event=>{
                setAction(event.target.value as typeof action);setConfirmation("");setBackupVerified(false);}}>
                <option value="create_database">Create database</option>
                <option value="delete_database">Delete database (irreversible)</option>
              </select>
            </label>
            <label className="block text-sm text-[#b8d5c2]">Full database name
              <input className={control+" mt-2"} value={database} maxLength={64}
                onChange={event=>{setDatabase(event.target.value);setConfirmation("");}} placeholder="account_database"/>
            </label>
            {action==="delete_database"&&<>
              <div className="flex gap-3 rounded-xl border border-red-500/50 bg-red-950/20 p-4 text-sm text-red-200"><ShieldAlert size={21} className="shrink-0"/> Deletion permanently removes the database on the provider. Do not proceed unless its external backup has been independently restored and verified.</div>
              <label className="flex items-start gap-3 text-sm text-[#e5d5ce]">
                <input type="checkbox" className="mt-1 h-5 w-5 accent-emerald-500" checked={backupVerified} onChange={event=>setBackupVerified(event.target.checked)}/>
                I verified an external, restorable backup of this exact database.
              </label>
            </>}
            <label className="block text-sm text-[#b8d5c2]">Type <code className="text-emerald-300">{expected||"CREATE account_database"}</code> to confirm
              <input className={control+" mt-2"} autoComplete="off" value={confirmation} onChange={event=>setConfirmation(event.target.value)} placeholder="Type exact phrase"/>
            </label>
            <button className={button+(action==="delete_database"?" border-red-600 bg-red-950/50":"")}
              type="submit" disabled={busy||!writes||!inventory?.configured||(action==="delete_database"&&(!destructive||!backupVerified))||!database||confirmation!==expected}>
              {action==="delete_database"?<Trash2 size={17}/>:<Database size={17}/>}
              {busy?"Processing…":action==="delete_database"?"Delete selected database":"Create database"}
            </button>
          </form>
        </section>}

        {view==="advanced"&&<AdvancedCpanelTools
          selectedFile={selectedFile} roots={roots} configured={inventory?.configured===true}
          writesEnabled={writes} destructiveEnabled={destructive}
          backupEnabled={inventory?.backupEnabled === true} account={inventory?.account||""}/>}
        <footer className="mt-8 flex items-start gap-3 rounded-xl border border-[#315442] bg-[#13251c] p-4 text-sm leading-6 text-[#aec6b7]">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-emerald-300"/>
          <p>Actions are scoped to cPanel account permissions. This console cannot recreate a cPanel account through WHM. Keep tokens in protected server environment settings, rotate exposed credentials, and test on staging before enabling writes.</p>
        </footer>
      </div>
    </main>
  </>;
}
