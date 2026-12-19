import { useEffect, useRef, useState, type FormEvent } from "react";
import { ArrowRight, Plus, Trash2, Globe2, Server, Code2 } from "lucide-react";
import { siteTypes, type SiteType } from "@/server/infra/control-plane/site-types";

interface Env {
  key: string;
  value: string;
  target: ("production" | "preview" | "development")[];
  type: "encrypted";
}
interface Capabilities {
  credentials: { github: boolean; vercel: boolean; registry: boolean };
  permissions: { writesEnabled: boolean; launchEnabled: boolean };
}
interface LaunchResult {
  status: string;
  stage: string;
  siteType: SiteType;
  hosting: string;
  next?: string;
  workspaceLinked?: boolean;
  repo?: { fullName: string; url: string };
  project?: { id: string; name: string; linked: boolean };
}
const field = "mt-1 w-full min-w-0 rounded-xl border border-[#39664b] bg-[#101714] px-4 py-3 text-sm text-white outline-none focus:border-[#00b980]";
const label = "block text-xs font-semibold text-[#c6efdf]";
export default function LaunchForm({ owner = "omarreact" }: { owner?: string }) {
  const idempotencyKey = useRef<string | null>(null);
  const [lookupKey,setLookupKey]=useState("");
  const [name, setName] = useState("");
  const [siteType, setSiteType] = useState<SiteType>("nextjs");
  const [domain, setDomain] = useState("");
  const [cmsOrigin, setCmsOrigin] = useState("");
  const [template, setTemplate] = useState("");
  const [privateRepo, setPrivateRepo] = useState(true);
  const [envs, setEnvs] = useState<Env[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<LaunchResult | null>(null);
  const [capabilities, setCapabilities] = useState<Capabilities | null>(null);
  const [readinessError, setReadinessError] = useState("");
  useEffect(() => {
    let active = true;
    fetch("/api/infra/control-plane/capabilities", { credentials: "same-origin", cache: "no-store" })
      .then(async response => {
        const payload = await response.json() as Capabilities & { error?: string };
        if (!response.ok) throw new Error(payload.error || "Cannot verify integrations");
        if (active) setCapabilities(payload);
      }).catch(e => { if (active) setReadinessError(e instanceof Error ? e.message : "Cannot verify integrations"); });
    return () => { active = false; };
  }, []);
  const chosen = siteTypes.find(item => item.id === siteType)!;
  const isPhp = chosen.hosting === "external";
  const missing = [
    ...(!capabilities?.credentials.github ? ["GitHub automation"] : []),
    ...(!capabilities?.credentials.registry ? ["Redis workflow storage"] : []),
    ...(!isPhp && !capabilities?.credentials.vercel ? ["Vercel automation"] : []),
    ...(!capabilities?.permissions.writesEnabled ? ["Admin write permission"] : []),
    ...(!capabilities?.permissions.launchEnabled ? ["Project launch permission"] : []),
  ];
  const ready = Boolean(capabilities) && missing.length === 0 && !readinessError;
  const invalidate = () => { idempotencyKey.current = null; setResult(null); };
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !ready) return;
    setBusy(true);
    setError("");
    if (!idempotencyKey.current) idempotencyKey.current = crypto.randomUUID();
    setLookupKey(idempotencyKey.current);
    try {
      const response = await fetch("/api/infra/control-plane/launch", {
        method: "POST",
        credentials: "same-origin",
        headers: { "Content-Type": "application/json", "Idempotency-Key": idempotencyKey.current },
        body: JSON.stringify({
          name, siteType, domain: domain.trim() || undefined,
          cmsOrigin: cmsOrigin.trim() || undefined,
          private: privateRepo,
          template: template.trim() ? { owner, repo: template.trim() } : undefined,
          env: isPhp ? [] : envs.filter(item => item.key.trim()),
        }),
      });
      const payload = await response.json() as { error?: string; launch?: LaunchResult };
      if (!response.ok || !payload.launch) throw new Error(payload.error || "Creation request rejected");
      setResult(payload.launch);
      setEnvs([]);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to create project");
    } finally { setBusy(false); }
  }
  return <section className="min-w-0 rounded-3xl border border-[#2e6045] bg-[#16291f] p-5 sm:p-8">
    <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[.17em] text-[#75e7bf]"><Code2 size={16}/> Project builder</div>
    <h2 className="mt-2 text-2xl font-bold">Create a new project</h2>
    <p className="mt-2 text-sm leading-6 text-[#a8bfaf]">Select the application type. GitHub source is generated automatically, with hosting provisioned only on compatible infrastructure.</p>
    {readinessError && <p role="alert" className="mt-4 rounded-lg border border-amber-600/40 p-3 text-sm text-amber-200">{readinessError}</p>}
    {!capabilities && !readinessError && <p role="status" className="mt-4 text-sm text-[#9dc1ae]">Checking provider connections…</p>}
    {capabilities && !ready && <div className="mt-4 rounded-xl border border-amber-600/40 bg-amber-950/20 p-4" role="status">
      <p className="text-sm font-semibold text-amber-200">Project creation requires setup</p>
      <p className="mt-2 text-xs text-amber-100">Missing: {missing.join(", ")}. Configure server-only Vercel environment variables and permissions before creating external resources.</p>
    </div>}
    <form onSubmit={submit} className="mt-7 space-y-5"><fieldset disabled={busy} className="space-y-5">
      <label className={label}>Choose site installation type
        <select className={field} value={siteType} onChange={e => {
          setSiteType(e.target.value as SiteType); setEnvs([]); setCmsOrigin(""); invalidate();
        }}>
          {siteTypes.map(type => <option value={type.id} key={type.id}>{type.label}</option>)}
        </select>
      </label>
      <div aria-live="polite" className="rounded-xl border border-[#39664b] bg-[#10231a] p-4">
        <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-[#a2e8c7]">
          {isPhp ? <Server size={17}/> : <Globe2 size={17}/>}
          {chosen.hosting === "external" ? "Managed PHP / VPS required" : chosen.hosting === "hybrid" ? "Vercel frontend + separate PHP CMS" : "GitHub → Vercel"}
        </div>
        <p className="mt-1 text-xs leading-6 text-[#bfd4ca]">{chosen.description}</p>
      </div>
      <label className={label}>Repository / project name
        <input className={field} required minLength={2} maxLength={80} pattern="[a-z][a-z0-9-]*" value={name}
          onChange={e => { setName(e.target.value.toLowerCase()); invalidate(); }} placeholder="my-new-project"/>
      </label>
      <label className={label}>Custom domain (optional)
        <input className={field} value={domain} onChange={e => { setDomain(e.target.value.trim().toLowerCase()); invalidate(); }}
          placeholder="site.pincodeit.com" autoComplete="off"/>
      </label>
      {(siteType === "wordpress" || siteType === "headless-wordpress") &&
        <label className={label}>Existing WordPress origin URL (optional, HTTPS only)
          <input type="url" className={field} value={cmsOrigin} onChange={e => { setCmsOrigin(e.target.value); invalidate(); }}
            placeholder="https://cms.pincodeit.com" autoComplete="url"/>
        </label>}
      <label className={label}>Approved template repository (optional)
        <input className={field} value={template} onChange={e => { setTemplate(e.target.value); invalidate(); }}
          placeholder="Leave empty for generated starter" pattern="[a-z][a-z0-9-]*"/>
      </label>
      <label className="flex items-center gap-3 text-sm text-[#e0f4eb]">
        <input type="checkbox" className="accent-[#00b980]" checked={privateRepo} onChange={e => { setPrivateRepo(e.target.checked); invalidate(); }}/>
        Private GitHub repository
      </label>
      {!isPhp && <div className="border-t border-[#2e6045] pt-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h3 className="font-bold">Vercel environment</h3><p className="mt-1 text-xs text-[#a8bfaf]">Secrets are sent only to the server and never displayed after creation.</p></div>
          <button type="button" className="flex items-center gap-1 text-sm text-[#75e7bf]" onClick={() => {
            setEnvs(list => [...list, { key: "", value: "", target: ["production"], type: "encrypted" }]); invalidate();
          }}><Plus size={16}/> Add variable</button>
        </div>
        {envs.map((env, i) => <div key={i} className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_100px_32px]">
          <input className={field} aria-label={"Environment variable name " + (i+1)} placeholder="KEY" value={env.key} onChange={e => {
            setEnvs(items => items.map((item, j) => j === i ? { ...item, key: e.target.value } : item)); invalidate();
          }}/>
          <input className={field} aria-label={"Environment variable secret " + (i+1)} type="password" autoComplete="off" value={env.value} placeholder="Value" onChange={e => {
            setEnvs(items => items.map((item, j) => j === i ? { ...item, value: e.target.value } : item)); invalidate();
          }}/>
          <select className={field} aria-label={"Environment target " + (i+1)} value={env.target[0]} onChange={e => {
            setEnvs(items => items.map((item, j) => j === i ? { ...item, target: [e.target.value as Env["target"][number]] } : item)); invalidate();
          }}>
            <option value="production">Production</option><option value="preview">Preview</option><option value="development">Development</option>
          </select>
          <button type="button" aria-label={"Remove variable " + (i+1)} className="self-end rounded-lg p-3 text-[#ffab9c]" onClick={() => { setEnvs(items => items.filter((_, j) => j !== i)); invalidate(); }}><Trash2 size={17}/></button>
        </div>)}
      </div>}
      <div className="break-all text-xs text-[#c6efdf]"><label className={label}>Recorded launch reference<input className={field} placeholder="Paste a saved launch UUID" value={lookupKey} onChange={event=>setLookupKey(event.target.value)}/></label><button type="button" disabled={busy||!lookupKey} className="mt-2 underline disabled:opacity-50" onClick={async()=>{setBusy(true);setError("");try{const response=await fetch("/api/infra/control-plane/launch?key="+encodeURIComponent(lookupKey),{cache:"no-store"});const data=await response.json();if(!response.ok||!data.launch)throw new Error(data.error||"Launch record not found. Keep this reference before retrying.");setResult(data.launch);}catch(e){setError(e instanceof Error?e.message:"Status unavailable");}finally{setBusy(false);}}}>Check recorded status</button><p>Save this reference. Inspect partial resources before starting another launch.</p></div>
      {error && <p role="alert" className="rounded-xl bg-red-950/50 p-3 text-sm text-red-200">{error}</p>}
      {result && <div role="status" className="space-y-2 rounded-xl border border-[#2e6045] bg-[#10281e] p-4 text-sm">
        <strong className="block text-[#75e7bf]">{result.siteType}: {result.status}</strong>
        <p>Latest step: {result.stage}</p>
        {result.repo && <a target="_blank" rel="noopener noreferrer" className="block break-all underline" href={result.repo.url}>GitHub: {result.repo.fullName}</a>}
        {result.project && <a target="_blank" rel="noopener noreferrer" className="block break-all underline" href={"https://vercel.com/dashboard"}>Vercel: {result.project.name}</a>}
        {result.next && <p className="text-[#c4d8cc]">{result.next}</p>}
        {result.repo && result.workspaceLinked === false && <p className="text-amber-200">Not in the workspace project list yet. Projects are added by hand: add one on the Projects page with GitHub repository {result.repo.fullName}, and later launch updates will link to it.</p>}
      </div>}
      <button disabled={busy || !ready} type="submit" className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#00b980] px-5 py-4 font-bold text-[#0d4033] hover:bg-[#22ce98] disabled:opacity-50">
        {busy ? "Creating resources…" : !ready ? "Configure connections to create" : isPhp ? "Create repository & register PHP origin" : "Create project & connect Vercel"} <ArrowRight size={17}/>
      </button>
      <p className="text-xs leading-5 text-[#a8bfaf]">Requires server-side provider credentials, Redis ledger and administrator write flags. WordPress/PHP installation requires a separate hosting connection.</p>
    </fieldset></form>
  </section>;
}
