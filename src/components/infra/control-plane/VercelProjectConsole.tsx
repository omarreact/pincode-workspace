import {useCallback,useEffect,useRef,useState,type FormEvent} from "react";
import {Activity,ArrowUpRight,Cloud,GitBranch,KeyRound,
  Loader2,RefreshCw,Rocket,ShieldCheck,Terminal} from "lucide-react";
import VercelActions from "./VercelActions";
import { requestJson } from "@/lib/infra/client-api";
type Project={id:string;name:string};
type Domain={name:string;verified:boolean};
type Deployment={id?:string;url?:string;state?:string;created?:number};
type Info={project:Project;domains:Domain[];deployments:Deployment[]};
type Env={id:string;key:string;target:string[];type?:string};
type Log={type?:string;created?:number;payload?:unknown};
const field="w-full min-w-0 rounded-xl border border-[#39664b] bg-[#101714] px-3 py-3 text-sm text-[#f2fff6] outline-none focus:border-[#00b980]";
const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#39664b] bg-[#18382a] px-4 py-2 text-sm font-semibold text-[#d9f8e7] transition hover:border-[#00b980] disabled:opacity-40";
const api = requestJson;
export default function VercelProjectConsole(){
  const selectionVersion=useRef(0);
  const selectedRef=useRef("");
  const logVersion=useRef(0);
  const [projects,setProjects]=useState<Project[]>([]);
  const [selected,setSelected]=useState("");
  const [detail,setDetail]=useState<Info|null>(null);
  const [envs,setEnvs]=useState<Env[]>([]);
  const [deployment,setDeployment]=useState("");
  const [logs,setLogs]=useState<Log[]>([]);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [envName,setEnvName]=useState("");
  const [envValue,setEnvValue]=useState("");
  const [envTarget,setEnvTarget]=useState("preview");
  const [deployRef,setDeployRef]=useState("main");
  const [deployTarget,setDeployTarget]=useState("preview");
  const [confirmation,setConfirmation]=useState("");
  const [search,setSearch]=useState("");

  const loadProjects=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const data=await api("/api/infra/vercel/projects") as {projects?:Project[]};
      setProjects(data.projects||[]);
    }catch(e){setError(e instanceof Error?e.message:"Vercel projects unavailable")}
    finally{setLoading(false)}
  },[]);
  useEffect(()=>{void loadProjects()},[loadProjects]);

  const select=useCallback(async(id:string)=>{
    const version=++selectionVersion.current;
    const changed=selectedRef.current!==id;
    selectedRef.current=id;
    logVersion.current++;
    setSelected(id);setLogs([]);setDeployment("");setError("");
    if(changed){setDetail(null);setEnvs([]);setEnvValue("");setEnvName("");setConfirmation("");setNotice("");}
    if(!id){setLoading(false);return;}
    setLoading(true);
    const [projectResult,envResult]=await Promise.allSettled([
      api("/api/infra/vercel/projects?"+new URLSearchParams({projectId:id})),
      api("/api/infra/vercel/manage-env?"+new URLSearchParams({projectId:id}))
    ]);
    if(version!==selectionVersion.current)return;
    if(projectResult.status==="fulfilled")setDetail(projectResult.value as unknown as Info);
    if(envResult.status==="fulfilled")setEnvs((envResult.value as {envs?:Env[]}).envs||[]);
    else setEnvs([]);
    const failures=[projectResult,envResult].filter(item=>item.status==="rejected");
    setError(failures.map(item=>item.status==="rejected" ? String(item.reason instanceof Error?item.reason.message:"Project data unavailable") : "").join(" · "));
    setLoading(false);
  },[]);

  async function getLogs(id:string){
    const version=++logVersion.current;
    setDeployment(id);setLogs([]);setBusy(true);setError("");
    try{
      const result=await api("/api/infra/vercel/deployment-events?"+
        new URLSearchParams({deploymentId:id}));
      const data=result.events;
      // Vercel returns an array of log events; treat provider content as
      // untrusted text and show a bounded extract, never as HTML.
      if(version!==logVersion.current)return;
      setLogs(Array.isArray(data)?(data as Log[]).slice(0,100):[]);
    }catch(e){if(version===logVersion.current)setError(e instanceof Error?e.message:"Build logs unavailable")}
    finally{if(version===logVersion.current)setBusy(false)}
  }

  async function saveEnv(event:FormEvent){
    event.preventDefault();if(!selected)return;
    setBusy(true);setError("");setNotice("");
    try{
      await api("/api/infra/vercel/manage-env",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({action:"create",projectId:selected,env:{
          key:envName.trim(),value:envValue,type:envTarget==="development"?"encrypted":"sensitive",target:[envTarget]
        }})
      });
      setNotice("Environment variable saved. Redeploy to apply it.");
      setEnvValue("");setEnvName("");
      const d=await api("/api/infra/vercel/manage-env?"+new URLSearchParams({projectId:selected}));
      setEnvs((d as {envs?:Env[]}).envs||[]);
    }catch(e){setError(e instanceof Error?e.message:"Environment variable was not saved")}
    finally{setBusy(false)}
  }
  async function triggerDeployment(event:FormEvent){
    event.preventDefault();if(!selected||confirmation!=="DEPLOY"||!deployRef.trim())return;
    setBusy(true);setError("");setNotice("");
    try{
      const result=await api("/api/infra/vercel/deploy",{method:"POST",
        headers:{"Content-Type":"application/json"},body:JSON.stringify({
          projectId:selected,ref:deployRef.trim(),target:deployTarget,confirmation:"DEPLOY"
        })});
      setNotice("Deployment requested: "+String(result.id||"queued")+
        ". Refresh project status to check its result.");
      setConfirmation("");
      await select(selected);
    }catch(e){setError(e instanceof Error?e.message:"Vercel refused deployment")}
    finally{setBusy(false)}
  }
  const filtered=projects.filter(p=>p.name.toLowerCase().includes(search.trim().toLowerCase()));
  return <section className="min-w-0 space-y-5">
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#2e6045] bg-[#16291f] p-5">
      <div><p className="text-xs font-bold uppercase tracking-wider text-[#75e7bf]">
        Vercel server management</p><h2 className="mt-2 text-2xl font-bold">Project console</h2>
        <p className="mt-2 text-sm text-[#a8bfaf]">Domains, deployments, build events and environment-key inventory.</p>
      </div>
      <button className={button} type="button" onClick={()=>void loadProjects()} disabled={loading}>
        <RefreshCw size={15}/> Refresh projects</button>
    </div>
    <div className="grid gap-4 lg:grid-cols-[minmax(240px,340px)_minmax(0,1fr)]">
      <aside className="min-w-0 space-y-3 rounded-2xl border border-[#2e6045] bg-[#16291f] p-4">
        <label className="block text-xs text-[#a8bfaf]">Find a Vercel project
          <input className={field+" mt-2"} type="search" placeholder="Filter projects" value={search}
            onChange={e=>setSearch(e.target.value)}/>
        </label>
        <div className="max-h-[420px] space-y-1 overflow-y-auto">
          {filtered.map(project=><button key={project.id} type="button"
            aria-pressed={selected===project.id}
            className={"flex w-full min-w-0 items-center gap-2 rounded-lg px-3 py-3 text-left text-sm "+
              (selected===project.id?"bg-[#00b980] font-semibold text-[#0d4033]":"text-[#cde5d5] hover:bg-[#214b35]")}
            disabled={busy} onClick={()=>void select(project.id)}>
            <Cloud size={17} className="shrink-0"/>
            <span className="min-w-0 truncate">{project.name}</span>
          </button>)}
          {filtered.length===0&&<p className="p-3 text-xs text-[#a8bfaf]">
            {loading?"Loading projects…":"No matching projects in this connected Vercel team."}</p>}
        </div>
      </aside>
      <div className="min-w-0 space-y-5">
        {loading&&<p role="status" className="flex items-center gap-2 text-sm text-[#b2d3be]"><Loader2 size={17} className="animate-spin"/> Loading project data…</p>}
        {error&&<p role="alert" className="break-words rounded-xl border border-rose-500/40 bg-rose-950/30 p-4 text-sm text-rose-200">{error}</p>}
        {notice&&<p role="status" className="rounded-xl border border-emerald-500/40 bg-emerald-950/20 p-4 text-sm text-emerald-200">{notice}</p>}
        {!detail&&!loading&&<p className="rounded-2xl border border-dashed border-[#39664b] p-8 text-sm text-[#a8bfaf]">
          Select a project to view its deployments, domains and configuration.</p>}
        {detail&&<>
          <div className="min-w-0 space-y-3 rounded-2xl border border-[#2e6045] bg-[#16291f] p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xl font-bold">{detail.project?.name||selected}</h3>
              <button type="button" className={button} disabled={busy||loading} onClick={()=>void select(selected)}><RefreshCw size={15}/> Refresh</button>
            </div>
            <h4 className="mt-4 flex items-center gap-2 text-sm font-bold"><Cloud size={17}/> Domains</h4>
            {detail.domains.map(d=><div key={d.name} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-xl bg-[#101714] p-3 text-sm">
              <a target="_blank" rel="noopener noreferrer" className="break-all text-[#79e5bd] underline" href={"https://"+d.name}>{d.name}</a>
              <span className={d.verified?"text-emerald-300":"text-amber-300"}>{d.verified?"Verified":"Pending verification"}</span>
            </div>)}
            {detail.domains.length===0&&<p className="text-xs text-[#a8bfaf]">No domains returned.</p>}
            <h4 className="mt-5 flex items-center gap-2 text-sm font-bold"><Activity size={17}/> Recent deployments</h4>
            {detail.deployments.map((dep,index)=><div key={dep.id||index} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-xl bg-[#101714] p-3 text-xs">
              <div className="min-w-0">
                <p className="max-w-full truncate text-[#cde5d5]">{dep.url||dep.id||"Deployment"}</p>
                <span className="mt-1 block text-[#8ab49d]">{dep.state||"Unknown"}{dep.created?" · "+new Date(dep.created).toLocaleString():""}</span>
              </div>
              <div className="flex gap-2">
                {dep.id&&<button type="button" className={button} disabled={busy} onClick={()=>void getLogs(dep.id!)}><Terminal size={14}/> Logs</button>}
                {dep.url&&<a className={button} href={"https://"+dep.url} target="_blank" rel="noopener noreferrer" aria-label="Open deployment"><ArrowUpRight size={14}/></a>}
              </div>
            </div>)}
            {detail.deployments.length===0&&<p className="text-xs text-[#a8bfaf]">No deployments returned.</p>}
          </div>
          <div className="min-w-0 rounded-2xl border border-[#2e6045] bg-[#16291f] p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold"><Terminal size={19}/> Build/deployment events</h3>
            <p className="mt-2 text-xs text-[#a8bfaf]">Select Logs on a deployment. Events are limited to 100 and displayed as untrusted text.</p>
            {deployment&&<p className="mt-3 break-all text-xs text-[#79e5bd]">{deployment}</p>}
            {logs.length>0&&<div className="mt-3 max-h-96 overflow-auto rounded-xl bg-[#08110b] p-4">
              {logs.map((entry,index)=><p key={index} className="whitespace-pre-wrap break-all border-b border-white/10 py-2 font-mono text-xs leading-5">
                {entry.created?new Date(entry.created).toLocaleTimeString()+" ":""}
                {entry.type||"event"} · {JSON.stringify(entry.payload??{}).slice(0,1400)}
              </p>)}
            </div>}
            {deployment&&logs.length===0&&<p className="mt-3 text-xs text-[#a8bfaf]">
              No build events available, or this deployment has no accessible logs.</p>}
          </div>
          <div className="min-w-0 rounded-2xl border border-[#2e6045] bg-[#16291f] p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold"><KeyRound size={19}/> Environment variables</h3>
            <p className="mt-2 text-xs text-[#a8bfaf]">Names, targets and types only. Existing secret values are never returned to the browser.</p>
            <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
              {envs.map(env=><div key={env.id} className="flex min-w-0 flex-wrap justify-between gap-2 rounded-lg bg-[#101714] p-3 text-xs">
                <span className="break-all font-mono">{env.key}</span>
                <span className="text-[#a8bfaf]">{env.target.join(", ")} · {env.type||"encrypted"}</span>
              </div>)}
              {envs.length===0&&<p className="text-xs text-[#a8bfaf]">No environment variables returned.</p>}
            </div>
            <details className="mt-5 rounded-lg border border-[#39664b] p-4">
              <summary className="cursor-pointer text-sm font-semibold">Add a sensitive variable</summary>
              <p className="mt-2 text-xs text-amber-200">Requires server-enabled provider writes. It never reveals existing values.</p>
              <form onSubmit={e=>void saveEnv(e)} className="mt-4 space-y-3">
                <label className="block text-xs">Variable name
                  <input className={field+" mt-2"} required maxLength={120}
                    pattern="[A-Za-z_][A-Za-z0-9_]*" value={envName} onChange={e=>setEnvName(e.target.value)}/>
                </label>
                <label className="block text-xs">New secret value
                  <input className={field+" mt-2"} type="password" autoComplete="off"
                    required value={envValue} onChange={e=>setEnvValue(e.target.value)}/>
                </label>
                <label className="block text-xs">Environment
                  <select className={field+" mt-2"} value={envTarget} onChange={e=>setEnvTarget(e.target.value)}>
                    <option value="preview">Preview</option><option value="production">Production</option>
                    <option value="development">Development</option>
                  </select>
                </label>
                <button className={button} type="submit" disabled={busy||!envName||!envValue}>
                  <KeyRound size={14}/> Save variable
                </button>
              </form>
            </details>
          </div>
          <VercelActions key={selected} projectId={selected} domains={detail.domains} deployments={detail.deployments} envs={envs} onRefresh={async()=>{if(selectedRef.current===selected)await select(selected);}}/>
          <div className="rounded-2xl border border-[#2e6045] bg-[#16291f] p-4 sm:p-5">
            <h3 className="flex items-center gap-2 text-lg font-bold"><Rocket size={19}/> Request a deployment</h3>
            <p className="mt-2 text-xs leading-5 text-[#a8bfaf]">Uses this project's existing GitHub connection. Writes are disabled unless authorized by the server.</p>
            <form className="mt-4 space-y-3" onSubmit={e=>void triggerDeployment(e)}>
              <label className="block text-xs">Git reference (branch, tag or commit)
                <input className={field+" mt-2"} required maxLength={200}
                  value={deployRef} onChange={e=>setDeployRef(e.target.value)}/>
              </label>
              <label className="block text-xs">Target
                <select className={field+" mt-2"} value={deployTarget}
                  onChange={e=>{setDeployTarget(e.target.value);setConfirmation("");}}>
                  <option value="preview">Preview (recommended)</option>
                  <option value="production">Production (releases to live domains)</option>
                </select>
              </label>
              <label className="block text-xs">
                Type DEPLOY to confirm {deployTarget==="production"?"LIVE production deployment":"preview deployment"}
                <input className={field+" mt-2"} value={confirmation} placeholder="DEPLOY"
                  onChange={e=>setConfirmation(e.target.value)}/>
              </label>
              <button className={button} type="submit" disabled={busy||confirmation!=="DEPLOY"}>
                <GitBranch size={15}/> Request {deployTarget} deployment
              </button>
            </form>
          </div>
        </>}
      </div>
    </div>
    <p className="mt-5 flex items-center gap-2 text-xs text-[#a8bfaf]"><ShieldCheck size={16}/>
      Only the connected Vercel team is accessible; missing provider permissions cannot be bypassed.
    </p>
  </section>;
}
