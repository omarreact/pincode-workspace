import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { CheckCircle2, UploadCloud, RefreshCw, FileText, History, MessageSquareWarning } from "lucide-react";
import type { AgencyRole, Project } from "@/server/infra/types/agency";

type Item = { id: string; title: string; note: string; status: string; currentVersion: number;
  currentVersionId: string; filename: string; sizeBytes: number; updatedAt: number;
  uploadedBy: string; downloadUrl: string | null };
type Version = { id: string; version: number; filename: string; sizeBytes: number;
  uploadedAt: number; downloadUrl: string | null };
type Result = { error?: string; items?: Item[]; versions?: Version[]; storageConfigured?: boolean };
const allowedTypes = ["application/pdf", "image/jpeg", "image/png", "image/webp",
  "application/zip", "text/plain",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document"];
const btn = "min-h-11 inline-flex items-center justify-center gap-2 rounded-xl bg-[#00b980] px-4 py-3 text-sm font-bold text-[#0d4033] disabled:opacity-40";
const field = "w-full min-w-0 rounded-xl border border-[#315b46] bg-[#0d1b15] px-3 py-3 text-sm text-white outline-none focus:border-[#00b980]";
function fileSize(bytes:number){return bytes < 1024 * 1024 ? Math.ceil(bytes/1024)+" KB" : (bytes/(1024*1024)).toFixed(1)+" MB";}
async function call<T>(body: unknown) {
  const response = await fetch("/api/infra/agency/deliverables", {
    method: "POST", headers: { "Content-Type": "application/json" },
    credentials: "same-origin", body: JSON.stringify(body),
  });
  const value = await response.json() as T & { error?: string };
  if (!response.ok) throw new Error(value.error || "Deliverable operation rejected");
  return value;
}
export default function DeliverableBoard({ project, role }: { project: Project; role: AgencyRole }) {
  const [items, setItems] = useState<Item[]>([]);
  const [storageConfigured, setStorageConfigured] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [revisionOf, setRevisionOf] = useState("");
  const [historyOf, setHistoryOf] = useState("");
  const [history, setHistory] = useState<Version[]>([]);
  const [reviewNotes, setReviewNotes] = useState<Record<string,string>>({});
  const fileInput = useRef<HTMLInputElement>(null);
  const tenantId = project.tenantId, projectId = project.id;
  const canUpload = role !== "client";
  const reload = useCallback(async () => {
    try {
      const url = "/api/infra/agency/deliverables?" + new URLSearchParams({tenantId,projectId});
      const response = await fetch(url,{cache:"no-store",credentials:"same-origin"});
      const data = await response.json() as Result;
      if (!response.ok) throw new Error(data.error || "Deliverables unavailable");
      setItems(data.items || []);
      setStorageConfigured(data.storageConfigured === true);
      setError("");
    } catch (e) { setError(e instanceof Error?e.message:"Deliverables unavailable"); }
  }, [tenantId, projectId]);
  useEffect(()=>{void reload();},[reload]);
  async function submitUpload(event: FormEvent) {
    event.preventDefault();
    const file = fileInput.current?.files?.[0];
    if (!file) { setError("Select a file to upload"); return; }
    if (!allowedTypes.includes(file.type)) { setError("This file type is not supported"); return; }
    if (file.size < 1 || file.size > 50*1024*1024) { setError("File must be between 1 byte and 50 MB"); return; }
    setBusy(true); setError(""); setSuccess("");
    try {
      const reservation = await call<{sessionId:string;uploadUrl:string}>({
        action:"prepare", tenantId,projectId,title,note,
        filename:file.name,contentType:file.type,sizeBytes:file.size,
        ...(revisionOf ? { deliverableId: revisionOf } : {}),
      });
      // Signed URL uses a short-lived direct-to-private-bucket PUT, not a browser provider token.
      const response = await fetch(reservation.uploadUrl, {
        method:"PUT", credentials:"omit", headers:{"Content-Type":file.type},body:file,
      });
      if (!response.ok) throw new Error("Private upload failed; verify Firebase Storage bucket CORS and signing permissions");
      await call({ action:"publish", tenantId,projectId,sessionId:reservation.sessionId });
      setTitle(""); setNote(""); setRevisionOf("");
      if(fileInput.current)fileInput.current.value="";
      setSuccess("New deliverable version published and sent for client review.");
      await reload();
    } catch(e){setError(e instanceof Error?e.message:"Upload failed");}
    finally{setBusy(false);}
  }
  async function review(item:Item,decision:"approved"|"changes_requested"){
    setBusy(true);setError("");setSuccess("");
    try {
      await call({action:"review",tenantId,projectId,deliverableId:item.id,
        versionId:item.currentVersionId,decision,comment:reviewNotes[item.id]||""});
      setSuccess(decision==="approved"?"Current version approved.":"Revision requested for this version.");
      setReviewNotes(v=>({...v,[item.id]:""}));await reload();
    }catch(e){setError(e instanceof Error?e.message:"Review failed");}
    finally{setBusy(false);}
  }
  async function loadHistory(item:Item){
    if(historyOf===item.id){setHistoryOf("");setHistory([]);return;}
    setBusy(true);
    try {
      const url="/api/infra/agency/deliverables?"+new URLSearchParams({tenantId,projectId,deliverableId:item.id});
      const response=await fetch(url,{cache:"no-store"});
      const data=await response.json() as Result;
      if(!response.ok)throw new Error(data.error||"Version history unavailable");
      setHistory(data.versions||[]);setHistoryOf(item.id);
    }catch(e){setError(e instanceof Error?e.message:"Version history unavailable");}
    finally{setBusy(false);}
  }
  return <section className="min-w-0 rounded-2xl border border-[#315b46] bg-[#14251d] p-5 text-white">
    <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold">Deliverables & approvals</h2>
        <p className="mt-1 text-xs text-[#a8bfaf]">Reviews apply to an exact immutable file version.</p></div>
      <button type="button" onClick={()=>void reload()} disabled={busy} aria-label="Refresh deliverables"
        className="rounded-lg border border-[#315b46] p-2 text-[#75e7bf]"><RefreshCw size={16}/></button>
    </div>
    {error&&<div role="alert" className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-sm text-rose-200">{error}</div>}
    {success&&<div role="status" className="mb-4 rounded-xl border border-[#35624b] bg-[#0d4033] p-3 text-sm text-[#dff8ef]">{success}</div>}
    {canUpload && <form onSubmit={e=>void submitUpload(e)} className="responsive-form-grid mb-6 grid min-w-0 gap-3 rounded-xl border border-[#315b46] bg-[#101714] p-4 sm:grid-cols-2">
      <h3 className="col-span-full font-semibold">Publish version</h3>
      <label className="text-xs text-[#a8bfaf]">Deliverable title<input required minLength={3} maxLength={160}
        className={"mt-2 "+field} value={title} onChange={e=>setTitle(e.target.value)}/></label>
      <label className="text-xs text-[#a8bfaf]">New or updated deliverable
        <select className={"mt-2 "+field} value={revisionOf} onChange={e=>setRevisionOf(e.target.value)}>
          <option value="">New deliverable</option>
          {items.map(i=><option key={i.id} value={i.id}>New version of {i.title}</option>)}
        </select>
      </label>
      <label className="text-xs text-[#a8bfaf]">File (up to 50 MB)
        <input required ref={fileInput} type="file"
          accept=".pdf,.png,.jpg,.jpeg,.webp,.zip,.txt,.docx"
          className={"mt-2 "+field+" file:mr-3 file:rounded-md file:border-0 file:bg-[#dff8ef] file:px-3 file:py-1 file:text-[#0d4033]"}/></label>
      <label className="text-xs text-[#a8bfaf]">Review notes
        <textarea maxLength={1000} rows={2} value={note} onChange={e=>setNote(e.target.value)}
          className={"mt-2 "+field}/></label>
      <button className={btn+" col-span-full"} type="submit" disabled={busy||!storageConfigured}>
        <UploadCloud size={17}/>{busy?"Uploading securely…":"Upload & request review"}</button>
      {!storageConfigured&&<p className="col-span-full text-xs text-amber-200">
        Firebase Storage signing must be configured before files can be uploaded.</p>}
    </form>}
    {!items.length&&<p className="rounded-xl border border-dashed border-[#315b46] p-8 text-center text-sm text-[#a8bfaf]">
      No deliverables have been published for this project.</p>}
    <div className="space-y-3">{items.map(item=><article key={item.id} className="rounded-xl border border-[#315b46] bg-[#101714] p-4">
      <div className="flex flex-wrap justify-between gap-3">
        <div className="min-w-0 break-words"><h3 className="font-semibold">{item.title}</h3>
          <p className="mt-1 break-all text-xs text-[#a8bfaf]">{item.filename} · {fileSize(item.sizeBytes)} · Version {item.currentVersion}</p>
          {item.note&&<p className="mt-2 text-sm text-[#d2e2d6]">{item.note}</p>}</div>
        <span className="h-fit rounded-full border border-[#365a48] px-3 py-1 text-xs text-[#a8eac5]">
          {item.status.replaceAll("_"," ")}</span>
      </div>
      <div className="mt-4 flex flex-wrap gap-3">
        {item.downloadUrl&&<a className="text-xs font-semibold text-[#75e7bf] underline"
          href={item.downloadUrl} target="_blank" rel="noopener noreferrer"><FileText size={14} className="mr-1 inline"/>Download version</a>}
        <button type="button" onClick={()=>void loadHistory(item)} disabled={busy}
          className="text-xs font-semibold text-[#75e7bf] underline"><History size={14} className="mr-1 inline"/>History</button>
      </div>
      {historyOf===item.id&&<div className="mt-3 min-w-0 rounded-lg border border-[#315b46] p-3 text-xs">
        {history.map(v=><p key={v.id} className="flex min-w-0 flex-wrap justify-between gap-3 py-1">
          <span>v{v.version}: {v.filename}</span>
          {v.downloadUrl&&<a href={v.downloadUrl} className="text-[#75e7bf] underline" target="_blank" rel="noopener noreferrer">Download</a>}
        </p>)}
      </div>}
      {role==="client"&&item.status==="pending_review"&&<div className="mt-4 border-t border-[#315b46] pt-4">
        <label className="block text-xs text-[#a8bfaf]">Review comments (required for changes)
          <textarea rows={2} maxLength={1000} className={"mt-2 "+field} value={reviewNotes[item.id]||""}
            onChange={e=>setReviewNotes(v=>({...v,[item.id]:e.target.value}))}/></label>
        <div className="mt-3 flex flex-wrap gap-2">
          <button type="button" disabled={busy} onClick={()=>void review(item,"approved")} className={btn}><CheckCircle2 size={16}/>Approve version</button>
          <button type="button" disabled={busy||(reviewNotes[item.id]||"").trim().length<10}
            onClick={()=>void review(item,"changes_requested")}
            className="inline-flex items-center gap-2 rounded-xl border border-[#9e725a] px-4 py-3 text-sm text-amber-200 disabled:opacity-40">
            <MessageSquareWarning size={16}/>Request changes</button>
        </div>
      </div>}
    </article>)}</div>
  </section>;
}
