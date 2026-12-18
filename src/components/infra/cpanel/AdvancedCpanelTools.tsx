import { useEffect, useState } from "react";
import { AlertTriangle, ClipboardCheck, FileCode2, FilePlus2, History, Loader2,
  RefreshCw, ShieldCheck, Trash2, Upload, Users } from "lucide-react";

type OperationName =
  "create_db_user" | "delete_db_user" | "grant_db_user" |
  "create_ftp" | "delete_ftp" | "create_email" | "delete_email";
type AuditEvent = { actor: string; action: string; target: string; at: string; stage: string };
type AuditResponse = { events: AuditEvent[] };
const groups: { value: OperationName; label: string }[] = [
  { value: "create_db_user", label: "Create MySQL user" },
  { value: "delete_db_user", label: "Delete MySQL user" },
  { value: "grant_db_user", label: "Grant database privileges" },
  { value: "create_ftp", label: "Create FTP account" },
  { value: "delete_ftp", label: "Delete FTP account" },
  { value: "create_email", label: "Create email account" },
  { value: "delete_email", label: "Delete email account" },
];
const field = "mt-2 w-full min-h-11 rounded-xl border border-[#395c4b] bg-[#0d1e17] px-3 py-2.5 text-base text-white outline-none focus:border-emerald-400";
const button = "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#39634c] bg-[#19412c] px-4 py-2.5 text-sm font-semibold text-emerald-100 hover:border-emerald-400 disabled:cursor-not-allowed disabled:opacity-40";
const panel = "min-w-0 rounded-2xl border border-[#365746] bg-[#13231b] p-4 sm:p-6";
function humanError(error: unknown) { return error instanceof Error ? error.message : "Unknown operation error"; }

export default function AdvancedCpanelTools({
  selectedFile, roots, configured, writesEnabled, destructiveEnabled, backupEnabled, account,
}: {
  selectedFile?: string; roots: string[]; configured: boolean; writesEnabled: boolean; destructiveEnabled: boolean;
  backupEnabled: boolean; account: string;
}) {
  const [filename, setFilename] = useState(selectedFile || "public_html/index.html");
  const [content, setContent] = useState("");
  const [fileLoaded, setFileLoaded] = useState(false);
  const [destination, setDestination] = useState("");
  const [fileAction, setFileAction] = useState<"save_file" | "rename_file" | "trash_file">("save_file");
  const [fileConfirm, setFileConfirm] = useState("");
  const [backup, setBackup] = useState(false);
  const [fileBusy, setFileBusy] = useState(false);
  const [fileError, setFileError] = useState("");
  const [fileNotice, setFileNotice] = useState("");
  const [uploadDir, setUploadDir] = useState(roots[0] || "public_html");
  const [upload, setUpload] = useState<File | null>(null);
  const [uploadConfirm, setUploadConfirm] = useState("");
  const [job, setJob] = useState<OperationName>("create_db_user");
  const [username, setUsername] = useState("");
  const [domain, setDomain] = useState("");
  const [database, setDatabase] = useState("");
  const [privileges, setPrivileges] = useState("ALL PRIVILEGES");
  const [home, setHome] = useState(roots[0] || "public_html");
  const [password, setPassword] = useState("");
  const [jobConfirm, setJobConfirm] = useState("");
  const [jobBackup, setJobBackup] = useState(false);
  const [jobBusy, setJobBusy] = useState(false);
  const [jobError, setJobError] = useState("");
  const [jobNotice, setJobNotice] = useState("");
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [auditError, setAuditError] = useState("");
  const [auditBusy, setAuditBusy] = useState(false);
  const [backupConfirm, setBackupConfirm] = useState("");
  const [backupBusy, setBackupBusy] = useState(false);
  const [backupError, setBackupError] = useState("");
  const [backupNotice, setBackupNotice] = useState("");

  useEffect(() => {
    if (selectedFile) { setFilename(selectedFile); setFileLoaded(false); setContent(""); setFileConfirm(""); }
  }, [selectedFile]);
  const destructive = ["delete_db_user", "delete_ftp", "delete_email"].includes(job);
  const target = job === "create_ftp" ? username + "@" + domain :
    job === "create_email" || job === "delete_email" ? username + "@" + domain : username;
  const jobPhrase = (destructive ? "DELETE " : job === "grant_db_user" ? "GRANT " : "CREATE ") + target;
  const filePhrase = (fileAction === "save_file" ? "SAVE " : fileAction === "trash_file" ? "DELETE " : "RENAME ") + filename;
  const jobValid = Boolean(username) && jobConfirm === jobPhrase && writesEnabled &&
    configured && (!destructive || (destructiveEnabled && jobBackup)) &&
    (!["create_db_user","create_ftp","create_email"].includes(job) || password.length >= 16);
  const fileValid = Boolean(filename) && fileConfirm === filePhrase && writesEnabled && configured &&
    (fileAction !== "trash_file" || destructiveEnabled) &&
    (fileAction !== "save_file" || (fileLoaded && backup)) &&
    (fileAction !== "rename_file" || Boolean(destination));

  async function loadFile() {
    setFileBusy(true); setFileError(""); setFileNotice(""); setFileLoaded(false);
    try {
      const response = await fetch("/api/infra/cpanel/file-content?" + new URLSearchParams({ path: filename }),
        { credentials:"same-origin", cache:"no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Cannot read file");
      setContent(String(data.content ?? "")); setFileLoaded(true);
    } catch (error) { setFileError(humanError(error)); }
    finally { setFileBusy(false); }
  }
  async function fileOperation() {
    setFileBusy(true); setFileError(""); setFileNotice("");
    try {
      const input = fileAction === "save_file" ?
        { action: fileAction, path: filename, content, backupVerified: backup, confirmation: fileConfirm } :
        fileAction === "trash_file" ?
          { action: fileAction, path: filename, backupVerified: backup, confirmation: fileConfirm } :
          { action: fileAction, path: filename, destination, confirmation: fileConfirm };
      const response = await fetch("/api/infra/cpanel/advanced", {
        method: "POST", credentials:"same-origin", headers:{ "Content-Type":"application/json" },
        body: JSON.stringify(input),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "File operation rejected");
      setFileNotice("cPanel accepted the operation. Reopen the file or inspect the account to confirm it applied.");
      setFileConfirm("");setBackup(false);
    } catch(error){setFileError(humanError(error));}
    finally {setFileBusy(false);}
  }
  async function uploadFile() {
    if (!upload) return;
    setFileBusy(true);setFileError("");setFileNotice("");
    try {
      const data = new FormData();data.set("dir",uploadDir);data.set("file",upload);data.set("confirmation",uploadConfirm);
      const response = await fetch("/api/infra/cpanel/upload", { method:"POST",credentials:"same-origin",body:data });
      const result = await response.json();
      if (!response.ok)throw new Error(result.error||"Upload failed");
      setFileNotice("Provider accepted the upload; verify the destination directory.");
      setUpload(null);setUploadConfirm("");
    } catch(error){setFileError(humanError(error));}
    finally {setFileBusy(false);}
  }
  async function accountOperation() {
    setJobBusy(true);setJobError("");setJobNotice("");
    try {
      let input: Record<string,unknown>={ action: job, confirmation: jobConfirm };
      if (job === "create_db_user")input={...input, username, password};
      else if (job === "delete_db_user")input={...input, username, backupVerified:jobBackup};
      else if (job === "grant_db_user")input={...input, username, database, privileges};
      else if (job === "create_ftp")input={...input, username, domain, password, homedir:home};
      else if (job === "delete_ftp")input={...input, username, backupVerified:jobBackup};
      else if (job === "create_email")input={...input, username, domain, password};
      else if (job === "delete_email")input={...input, username, domain, backupVerified:jobBackup};
      const response=await fetch("/api/infra/cpanel/advanced", {
        method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify(input),
      });
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Account operation rejected");
      setJobNotice("Provider accepted the request. Refresh inventory and audit history to verify the result.");
      setJobConfirm("");setPassword("");setJobBackup(false);
    }catch(error){setJobError(humanError(error));}
    finally{setJobBusy(false);}
  }
  async function startBackup() {
    setBackupBusy(true);setBackupError("");setBackupNotice("");
    try {
      const response=await fetch("/api/infra/cpanel/backups", {
        method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({confirmation:backupConfirm}),
      });
      const data=await response.json();
      if(!response.ok)throw new Error(data.error||"Backup request failed");
      setBackupNotice("Full-account backup requested. Refresh the inventory until completion, then download the archive outside cPanel and verify it.");
      setBackupConfirm("");
    }catch(error){setBackupError(humanError(error));}
    finally{setBackupBusy(false);}
  }
  async function loadAudit(){
    setAuditBusy(true);setAuditError("");
    try{
      const response=await fetch("/api/infra/cpanel/audit",{credentials:"same-origin",cache:"no-store"});
      const data=await response.json() as AuditResponse & {error?:string};
      if(!response.ok)throw new Error(data.error||"Audit unavailable");
      setEvents(data.events||[]);
    }catch(error){setAuditError(humanError(error));}
    finally{setAuditBusy(false);}
  }
  return <div className="mt-6 grid min-w-0 gap-5">
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-bold"><FileCode2 size={20} className="text-emerald-300"/> Website file read/write</h2>
      <p className="mt-2 text-sm leading-6 text-[#9db8a7]">Read and edit approved text files inside configured document roots. Sensitive configuration files are deliberately excluded. Keep an external backup before overwriting.</p>
      <label className="mt-5 block text-sm text-[#c8dfd0]">Account-relative file path
        <input className={field} value={filename} onChange={e=>{setFilename(e.target.value);setFileLoaded(false);setFileConfirm("");}} placeholder="public_html/index.html"/>
      </label>
      <button className={button+" mt-3"} type="button" disabled={!configured||fileBusy||!filename} onClick={()=>void loadFile()}>
        {fileBusy?<Loader2 size={16} className="animate-spin"/>:<FileCode2 size={16}/>} Read file
      </button>
      {fileLoaded&&<label className="mt-5 block text-sm text-[#c8dfd0]">File editor
        <textarea rows={12} className={field+" min-h-52 font-mono text-sm"} value={content} onChange={e=>{setContent(e.target.value);setFileConfirm("");}} spellCheck={false} maxLength={65000}/>
        <span className="mt-1 block text-xs text-[#9fb8a7]">{content.length.toLocaleString()} / 65,000 characters</span>
      </label>}
      <div className="mt-6 grid gap-3 md:grid-cols-2">
        <label className="text-sm text-[#c8dfd0]">Action
          <select className={field} value={fileAction} onChange={e=>{setFileAction(e.target.value as typeof fileAction);setFileConfirm("");}}>
            <option value="save_file">Save text file</option>
            <option value="rename_file">Rename file</option>
            <option value="trash_file">Move file to Trash</option>
          </select>
        </label>
        {fileAction==="rename_file"&&<label className="text-sm text-[#c8dfd0]">New account-relative path
          <input className={field} value={destination} onChange={e=>{setDestination(e.target.value);setFileConfirm("");}} placeholder="public_html/new-name.html"/>
        </label>}
      </div>
      {fileAction!=="rename_file"&&<label className="mt-4 flex items-start gap-2 text-sm text-[#d7e5d8]">
        <input className="mt-1 h-5 w-5 accent-emerald-500" type="checkbox" checked={backup} onChange={e=>setBackup(e.target.checked)}/>
        I have an externally saved, recoverable copy of the target file.
      </label>}
      <label className="mt-4 block text-sm text-[#c8dfd0]">Type <code className="break-all text-emerald-300">{filePhrase}</code> to confirm
        <input className={field} value={fileConfirm} onChange={e=>setFileConfirm(e.target.value)} autoComplete="off"/>
      </label>
      <button className={button+" mt-4"} type="button" disabled={!fileValid||fileBusy||((fileAction==="trash_file"||fileAction==="save_file")&&!backup)}
        onClick={()=>void fileOperation()}>{fileAction==="trash_file"?<Trash2 size={16}/>:<FileCode2 size={16}/>}
        {fileBusy?"Processing…":fileAction==="trash_file"?"Move file to Trash":"Submit file change"}</button>
      {fileError&&<p role="alert" className="mt-4 text-sm text-red-300">{fileError}</p>}
      {fileNotice&&<p role="status" className="mt-4 text-sm text-emerald-300">{fileNotice}</p>}
    </section>
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-bold"><Upload size={20} className="text-emerald-300"/> Upload images, documents & code files</h2>
      <p className="mt-2 text-sm text-[#9db8a7]">Multipart UAPI uploads; one file at a time, up to 5 MB. Existing filenames may be overwritten by the provider. Do not upload untrusted PHP.</p>
      <label className="mt-4 block text-sm text-[#c8dfd0]">Destination website directory
        <input className={field} value={uploadDir} onChange={e=>setUploadDir(e.target.value)}/>
      </label>
      <label className="mt-4 block text-sm text-[#c8dfd0]">Choose file
        <input type="file" className={field} onChange={e=>{setUpload(e.target.files?.[0]||null);setUploadConfirm("");}}/>
      </label>
      {upload&&<label className="mt-4 block text-sm text-[#c8dfd0]">Type <code className="text-emerald-300">UPLOAD {upload.name}</code>
        <input className={field} autoComplete="off" value={uploadConfirm} onChange={e=>setUploadConfirm(e.target.value)}/>
      </label>}
      <button className={button+" mt-4"} type="button"
        disabled={!writesEnabled||!configured||!upload||uploadConfirm!=="UPLOAD "+upload?.name||fileBusy}
        onClick={()=>void uploadFile()}><FilePlus2 size={17}/> Upload file</button>
    </section>
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-bold"><Users size={20} className="text-emerald-300"/> Database users, FTP & email</h2>
      <p className="mt-2 text-sm leading-6 text-[#9db8a7]">Select an allowlisted UAPI operation. Passwords go only to the server and are excluded from durable audit history. Account deletion and credential rotation can interrupt live sites.</p>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <label className="text-sm text-[#cadfd1]">Operation
          <select value={job} className={field} onChange={e=>{setJob(e.target.value as OperationName);setJobConfirm("");setPassword("");setJobBackup(false);}}>
            {groups.map(option=><option key={option.value} value={option.value}>{option.label}</option>)}
          </select>
        </label>
        <label className="text-sm text-[#cadfd1]">{job==="delete_ftp"?"Full FTP address":job.includes("email")?"Mailbox username":"Username"}
          <input className={field} value={username} onChange={e=>{setUsername(e.target.value);setJobConfirm("");}} placeholder={job==="delete_ftp"?"user@example.com":job.includes("db")?"account_dbuser":"user"}/>
        </label>
        {["grant_db_user"].includes(job)&&<label className="text-sm text-[#cadfd1]">Database
          <input className={field} value={database} onChange={e=>setDatabase(e.target.value)} placeholder="account_database"/>
        </label>}
        {job==="grant_db_user"&&<label className="text-sm text-[#cadfd1]">Privileges
          <select className={field} value={privileges} onChange={e=>setPrivileges(e.target.value)}>
            <option value="ALL PRIVILEGES">All privileges</option>
            <option value="SELECT">Read-only SELECT</option>
            <option value="SELECT,INSERT,UPDATE,DELETE">Select / insert / update / delete</option>
          </select>
        </label>}
        {["create_ftp","create_email","delete_email"].includes(job)&&<label className="text-sm text-[#cadfd1]">Domain
          <input className={field} value={domain} onChange={e=>{setDomain(e.target.value);setJobConfirm("");}} placeholder="example.com"/>
        </label>}
        {job==="create_ftp"&&<label className="text-sm text-[#cadfd1]">FTP home directory
          <input className={field} value={home} onChange={e=>setHome(e.target.value)} placeholder="public_html"/>
        </label>}
        {["create_db_user","create_ftp","create_email"].includes(job)&&<label className="text-sm text-[#cadfd1]">New password (16+ characters)
          <input className={field} type="password" value={password} onChange={e=>setPassword(e.target.value)} autoComplete="new-password" minLength={16}/>
        </label>}
      </div>
      {destructive&&<>
        <p className="mt-4 flex items-start gap-2 rounded-xl border border-amber-600/50 bg-amber-950/20 p-4 text-sm text-amber-100"><AlertTriangle size={18} className="shrink-0"/> This will revoke access or delete the selected account. Verify recovery and external backups first.</p>
        <label className="mt-3 flex items-center gap-2 text-sm text-[#c6dccc]"><input type="checkbox" className="h-5 w-5 accent-emerald-500" checked={jobBackup} onChange={e=>setJobBackup(e.target.checked)}/>I verified external backups and access recovery.</label>
      </>}
      <label className="mt-4 block text-sm text-[#cadfd1]">Type <code className="break-all text-emerald-300">{jobPhrase}</code> to confirm
        <input className={field} value={jobConfirm} onChange={e=>setJobConfirm(e.target.value)} autoComplete="off"/>
      </label>
      <button className={button+" mt-4"} type="button" disabled={!jobValid||jobBusy} onClick={()=>void accountOperation()}>
        {jobBusy?<Loader2 size={16} className="animate-spin"/>:<ShieldCheck size={16}/>} {destructive?"Confirm account deletion":"Submit account change"}
      </button>
      {jobError&&<p role="alert" className="mt-4 text-sm text-red-300">{jobError}</p>}
      {jobNotice&&<p role="status" className="mt-4 text-sm text-emerald-300">{jobNotice}</p>}
    </section>
    <section className={panel}>
      <h2 className="flex items-center gap-2 text-lg font-bold"><ShieldCheck size={20} className="text-emerald-300"/> Full-account backup</h2>
      <p className="mt-2 text-sm leading-6 text-[#aac2ae]">Start a full backup in the cPanel home directory. This consumes disk space and is not an off-server backup. A separate server flag and a one-hour duplicate-request lock protect against accidental repeated backups.</p>
      <label className="mt-4 block text-sm text-[#c9e0cd]">Type <code className="text-emerald-300">BACKUP {account}</code> to request a full backup
        <input className={field} value={backupConfirm} onChange={e=>setBackupConfirm(e.target.value)} autoComplete="off"/>
      </label>
      <button className={button+" mt-4"} type="button" disabled={!configured||!writesEnabled||!backupEnabled||backupBusy||backupConfirm!=="BACKUP "+account}
        onClick={()=>void startBackup()}>{backupBusy?<Loader2 size={16} className="animate-spin"/>:<ShieldCheck size={16}/>} Start full backup</button>
      {!backupEnabled&&<p className="mt-3 text-xs text-amber-200">Backup creation is disabled by server policy.</p>}
      {backupError&&<p role="alert" className="mt-3 text-sm text-red-300">{backupError}</p>}
      {backupNotice&&<p role="status" className="mt-3 text-sm text-emerald-300">{backupNotice}</p>}
    </section>
    <section className={panel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-lg font-bold"><History size={20} className="text-emerald-300"/> Security audit history</h2>
        <button className={button} type="button" disabled={auditBusy} onClick={()=>void loadAudit()}>
          {auditBusy?<Loader2 size={16} className="animate-spin"/>:<RefreshCw size={16}/>} Read audit events
        </button>
      </div>
      <p className="mt-2 text-sm text-[#a1bba9]">Latest 100 provider-action records, persisted in the configured Upstash audit store. A provider-accepted event is not a replacement for verifying actual server state.</p>
      {auditError&&<p className="mt-4 text-sm text-amber-200" role="status">{auditError}</p>}
      <ul className="mt-4 max-h-72 divide-y divide-[#2b4735] overflow-auto">
        {events.map((event,index)=><li key={index} className="grid gap-1 py-3 text-xs md:grid-cols-[170px_1fr_auto]">
          <span className="text-[#aac0b0]">{event.at ? new Date(event.at).toLocaleString():"—"}</span>
          <span className="break-all text-emerald-200">{event.action} · {event.target}</span>
          <span className="text-[#dfd4a4]">{event.stage}</span>
        </li>)}
        {!events.length&&<li className="py-3 text-sm text-[#a0b9a7]">No audit events loaded.</li>}
      </ul>
      <p className="mt-4 flex items-start gap-2 text-xs text-[#a8bcad]"><ClipboardCheck size={16} className="shrink-0"/> SSH/WHM account recreation, Softaculous administration and cron command editing require separately authenticated providers. They are not silently mapped to unrestricted shell commands.</p>
    </section>
  </div>;
}
