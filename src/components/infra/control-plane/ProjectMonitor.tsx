import { useEffect, useState } from "react";
import { RefreshCw, Activity } from "lucide-react";
type Project = {id:string;name:string};
type ManagedSite = {key:string;name:string;siteType:string;hosting:string;domain?:string;cmsOrigin?:string;status:string;stage:string;repo?:{fullName:string;url:string};project?:{id:string;name:string;linked:boolean};next?:string};
type Detail = {domains:{name:string;verified:boolean}[];deployments:{id?:string;url?:string;state?:string}[]};
export default function ProjectMonitor(){
  const [projects,setProjects]=useState<Project[]>([]);
  const [managed,setManaged]=useState<ManagedSite[]>([]);
  const [catalogError,setCatalogError]=useState("");
  const [selected,setSelected]=useState("");
  const [detail,setDetail]=useState<Detail|null>(null);
  const [error,setError]=useState("");
  const [busy,setBusy]=useState(false);
  async function load(id?:string){
    setBusy(true);setError("");
    try{
      const response=await fetch("/api/infra/vercel/projects"+(id?"?projectId="+encodeURIComponent(id):""),{credentials:"same-origin",cache:"no-store"});
      const data=await response.json();
      if(!response.ok) throw new Error(data.error||"Cannot load Vercel status");
      if(id)setDetail(data as Detail);else{setProjects(data.projects||[]);setDetail(null);}
    }catch(err){setError(err instanceof Error?err.message:"Unknown error");}
    finally{setBusy(false);}
  }
  async function loadCatalog() {
    try {
      const response = await fetch("/api/infra/control-plane/catalog", {credentials:"same-origin",cache:"no-store"});
      const data = await response.json() as {error?:string;projects?:ManagedSite[]};
      if (!response.ok) throw new Error(data.error || "Cannot load registered projects");
      setManaged(data.projects || []);setCatalogError("");
    } catch (e) { setCatalogError(e instanceof Error ? e.message : "Registry unavailable"); }
  }
  useEffect(()=>{void load();void loadCatalog();},[]);
  return <section className="min-w-0 rounded-3xl border border-[#2e6045] bg-[#16291f] p-6 sm:p-8">
    <div className="flex items-center justify-between gap-2"><span className="text-xs font-bold uppercase tracking-[.2em] text-[#75e7bf]">Provider monitor</span><button aria-label="Refresh" onClick={()=>{void load(selected||undefined);void loadCatalog();}} className="rounded-lg border border-[#39664b] p-2"><RefreshCw size={17} className={busy?"animate-spin":""}/></button></div>
    <h2 className="mt-2 flex items-center gap-3 text-2xl font-bold"><Activity size={22}/> Vercel projects</h2>
    <p className="mt-2 text-sm text-[#a8bfaf]">Project, DNS, and recent deployment status sourced from authenticated server routes.</p>
    {error&&<p role="alert" className="mt-5 rounded-xl bg-amber-950/50 p-4 text-sm text-amber-100">{error}</p>}
    <label className="mb-2 mt-7 block text-xs font-bold" htmlFor="monitor-project">Select project</label>
    <select id="monitor-project" value={selected} onChange={e=>{setSelected(e.target.value);void load(e.target.value||undefined);}} className="w-full min-w-0 rounded-xl border border-[#39664b] bg-[#101714] p-3 text-sm">
      <option value="">Choose a project...</option>{projects.map(p=><option value={p.id} key={p.id}>{p.name}</option>)}
    </select>
    {!detail&&<p className="mt-6 rounded-xl border border-dashed border-[#39664b] p-6 text-center text-sm text-[#a8bfaf]">{busy?"Loading...":projects.length+" accessible projects"}</p>}
    {detail&&<div className="mt-6 space-y-5">
      <div><h3 className="mb-3 font-bold">Domains</h3>{detail.domains.length?detail.domains.map(d=><div key={d.name} className="mb-2 flex min-w-0 flex-wrap justify-between gap-4 rounded-xl bg-[#101714] p-3 text-sm"><span className="break-all">{d.name}</span><span className={d.verified?"text-[#75e7bf]":"text-amber-300"}>{d.verified?"Verified":"DNS pending"}</span></div>):<p className="text-sm text-[#a8bfaf]">No domains attached</p>}</div>
      <div><h3 className="mb-3 font-bold">Recent deployments</h3>{detail.deployments.length?detail.deployments.map((d,i)=><div key={d.id||i} className="mb-2 flex justify-between gap-4 rounded-xl bg-[#101714] p-3 text-sm"><span className="truncate">{d.url||d.id}</span><span className="shrink-0 text-[#75e7bf]">{d.state||"Unknown"}</span></div>):<p className="text-sm text-[#a8bfaf]">No deployments returned</p>}</div>
    </div>}

    <div className="mt-8 border-t border-[#39664b] pt-6">
      <h3 className="font-bold">Managed project registry</h3>
      <p className="mt-2 text-xs text-[#a8bfaf]">Persistent control-plane records, including PHP origins that cannot run on Vercel. A created project is not automatically a live deployment.</p>
      {catalogError && <p role="alert" className="mt-3 rounded-lg bg-amber-950/50 p-3 text-xs">{catalogError}</p>}
      {!managed.length && !catalogError && <p className="mt-4 text-sm text-[#a8bfaf]">No provisioned sites registered yet.</p>}
      <div className="mt-4 space-y-3">{managed.map(site => <article key={site.key} className="min-w-0 space-y-2 rounded-xl border border-[#39664b] bg-[#101714] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2"><b className="break-all text-sm">{site.name}</b><span className="rounded-full bg-[#244536] px-3 py-1 text-xs text-[#9be9bf]">{site.status.replaceAll("_"," ")}</span></div>
        <p className="text-xs text-[#b1c6ba]">{site.siteType} · {site.hosting} · {site.stage}</p>
        {site.domain && <p className="break-all text-xs">{site.domain}</p>}
        {site.cmsOrigin && <p className="break-all text-xs">WordPress: {site.cmsOrigin}</p>}
        <div className="flex flex-wrap gap-4 text-xs text-[#79e5bd]">
          {site.repo && <a href={site.repo.url} target="_blank" rel="noopener noreferrer" className="underline">Open GitHub</a>}
          {site.project && <a href={"https://vercel.com/omarreacts-projects/" + encodeURIComponent(site.project.name)} target="_blank" rel="noopener noreferrer" className="underline">Open Vercel</a>}
        </div>
        {site.next && <p className="text-xs text-[#b1c6ba]">{site.next}</p>}
      </article>)}</div>
    </div>
  </section>;
}
