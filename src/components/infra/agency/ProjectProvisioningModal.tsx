import { useEffect, useRef, useState, type FormEvent } from "react";
import { Rocket, X } from "lucide-react";
type Job = { id: string; status: string; step: string; repository?: string; vercelProjectId?: string; errorCode?: string };
export default function ProjectProvisioningModal({ enabled = false, owner = "omarreact" }: { enabled?: boolean; owner?: string }) {
  const [open, setOpen] = useState(false);
  const [tenantId, setTenantId] = useState("pincode");
  const [slug, setSlug] = useState("");
  const [name, setName] = useState("");
  const [domain, setDomain] = useState("");
  const [templateRepo, setTemplateRepo] = useState("");
  const [privateRepo, setPrivateRepo] = useState(true);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const dialog = useRef<HTMLElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [lookupId,setLookupId]=useState("");
  const invalidate=()=>{idempotency.current=null;setResult(null);};
  useEffect(()=>{if(!open)return;const previous=document.body.style.overflow;document.body.style.overflow="hidden";dialog.current?.querySelector<HTMLElement>("button")?.focus();const key=(event:KeyboardEvent)=>{if(event.key==="Escape"){event.preventDefault();setOpen(false);}if(event.key==="Tab"){const items=Array.from(dialog.current?.querySelectorAll<HTMLElement>("button:not(:disabled),input:not(:disabled),select:not(:disabled),a[href]")||[]);const first=items[0],last=items[items.length-1];if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}}};document.addEventListener("keydown",key);return()=>{document.body.style.overflow=previous;document.removeEventListener("keydown",key);trigger.current?.focus();};},[open]);
  const idempotency = useRef<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    if (busy) return;
    if (!idempotency.current) idempotency.current = crypto.randomUUID();
    setLookupId(idempotency.current);
    setBusy(true); setError("");
    try {
      const response = await fetch("/api/infra/projects/provision", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotency.current },
        body: JSON.stringify({
          tenantId, name, slug, domain, private: privateRepo,
          template: { owner, repo: templateRepo }, env: [],
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Provisioning request rejected");
      setResult(payload.job);
    } catch (cause) { setError(cause instanceof Error ? cause.message : "Provisioning failed"); }
    finally { setBusy(false); }
  }
  const input = "w-full min-w-0 rounded-xl border border-emerald-700/40 bg-[#101714] p-3 text-sm text-white outline-none focus:border-emerald-400";
  return <div>
    <button ref={trigger} type="button" disabled={!enabled} title={!enabled ? "Provisioning requires Firebase and server-side GitHub/Vercel credentials" : undefined} onClick={() => setOpen(true)} className="flex items-center gap-2 rounded-xl bg-[#00b980] px-5 py-3 font-bold text-[#0d4033] disabled:cursor-not-allowed disabled:opacity-40"><Rocket size={17}/> New agency project</button>
    {open && <div className="fixed inset-0 z-[100] flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:items-center sm:p-5" role="presentation" onMouseDown={e => { if (e.target === e.currentTarget) setOpen(false); }}>
      <section ref={dialog} role="dialog" aria-modal="true" aria-labelledby="agency-new-title" className="w-full min-w-0 max-w-xl space-y-4 overflow-y-auto rounded-3xl border border-emerald-900/70 bg-[#111d20] p-4 text-white shadow-2xl max-h-[calc(100dvh-1.5rem)] sm:p-6">
        <div className="flex items-center justify-between"><h2 id="agency-new-title" className="text-xl font-bold">Provision agency project</h2><button type="button" aria-label="Close" onClick={() => setOpen(false)}><X size={22}/></button></div>
        <p className="text-sm text-slate-400">Creates the repository and Vercel resources and records progress. External creation is not atomic.</p>
        <form onSubmit={submit} className="space-y-3"><fieldset disabled={busy} className="space-y-3">
          <label className="block text-xs">Tenant ID<input className={input} required value={tenantId} onChange={e => {setTenantId(e.target.value);invalidate();}}/></label>
          <label className="block text-xs">Project name<input className={input} required value={name} onChange={e => {setName(e.target.value);invalidate();}}/></label>
          <label className="block text-xs">Slug<input className={input} pattern="[a-z][a-z0-9-]*" required value={slug} onChange={e => {setSlug(e.target.value);invalidate();}}/></label>
          <label className="block text-xs">Domain<input className={input} required value={domain} onChange={e => {setDomain(e.target.value);invalidate();}}/></label>
          <label className="block text-xs">Approved GitHub template ({owner} / …)<input className={input} required value={templateRepo} onChange={e => {setTemplateRepo(e.target.value);invalidate();}}/></label>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={privateRepo} onChange={e => {setPrivateRepo(e.target.checked);invalidate();}}/> Private repository</label>
          {error && <p role="alert" className="rounded-lg bg-red-950/60 p-3 text-sm text-red-200">{error}</p>}
          {result && <div role="status" className="rounded-lg bg-emerald-900/40 p-3 text-sm">
            <b>{result.status}</b> · {result.step}
            {result.repository && <p>GitHub: {result.repository}</p>}
            {result.vercelProjectId && <p>Vercel: {result.vercelProjectId}</p>}
            {result.errorCode && <p>Attention: {result.errorCode}</p>}
          </div>}
          <button type="submit" disabled={busy} className="w-full rounded-xl bg-[#00b980] p-3 font-bold text-emerald-950 disabled:opacity-50">{busy ? "Provisioning…" : "Provision project"}</button>
        </fieldset></form>
        <div className="space-y-2 border-t border-emerald-900 pt-3"><label className="block text-xs">Recorded job ID<input className={input} value={lookupId} onChange={e=>setLookupId(e.target.value)} placeholder="Paste a saved job reference"/></label><button type="button" disabled={busy||!lookupId} className="underline disabled:opacity-50" onClick={async()=>{setBusy(true);setError("");try{const response=await fetch("/api/infra/projects/provision/status?id="+encodeURIComponent(lookupId),{cache:"no-store"});const payload=await response.json();if(!response.ok)throw new Error(payload.error||"Status unavailable");setResult(payload.job);}catch(e){setError(e instanceof Error?e.message:"Status unavailable");}finally{setBusy(false);}}}>Check recorded status</button><p className="text-xs text-slate-400">Save the job ID. Inspect partial resources before starting another job.</p></div>
      </section>
    </div>}
  </div>;
}
