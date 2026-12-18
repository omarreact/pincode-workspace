import {useCallback,useEffect,useState,type FormEvent} from "react";
import {ArrowLeft,CheckCircle2,ChevronRight,Code2,ExternalLink,FilePlus2,FolderClosed,
  GitBranch,GitPullRequest,Loader2,RefreshCw,Save,ShieldAlert} from "lucide-react";

type Entry={name:string;path:string;type:string;sha:string;size:number|null};
type Branches={repository:string;defaultBranch:string;archived:boolean;
  branches:{name:string;protected:boolean}[];capped:boolean};
type Directory={type:"directory";path:string;branch:string;defaultBranch:string;archived:boolean;
  entries:Entry[];capped:boolean};
type File={type:"file";path:string;branch:string;defaultBranch:string;archived:boolean;
  sha:string;size:number;content:string|null;encoding:string;restricted:boolean;editable:boolean};
type Unsupported={type:"unsupported";path:string;branch:string;entryType:string};
type View=Directory|File|Unsupported;
const button="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-[#cbded2] bg-white px-3 py-2 text-xs font-semibold text-[#24583e] hover:border-[#00b980] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00b980] disabled:opacity-40";
const field="w-full min-w-0 rounded-xl border border-[#cbded2] bg-white px-3 py-2.5 text-sm text-[#101714] outline-none focus:border-[#00b980]";
function errorText(e:unknown){return e instanceof Error?e.message:"Operation unavailable"}
async function requestJson(url:string,init?:RequestInit){
  const res=await fetch(url,{cache:"no-store",credentials:"same-origin",...init});
  const data=await res.json() as Record<string,unknown>;
  if(!res.ok)throw new Error(typeof data.error==="string"?data.error:"GitHub operation failed");
  return data;
}
export default function GitHubFileBrowser({repo,writesEnabled}:{repo:string;writesEnabled:boolean}){
  const [info,setInfo]=useState<Branches|null>(null);
  const [branch,setBranch]=useState("");
  const [path,setPath]=useState("");
  const [view,setView]=useState<View|null>(null);
  const [editing,setEditing]=useState("");
  const [newPath,setNewPath]=useState("");
  const [branchSlug,setBranchSlug]=useState("");
  const [message,setMessage]=useState("");
  const [createMode,setCreateMode]=useState(false);
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [error,setError]=useState("");
  const [notice,setNotice]=useState("");
  const [allowWrites,setAllowWrites]=useState(false);
  const request=useCallback((q:Record<string,string>)=>"/api/infra/github/files?"+
    new URLSearchParams({repo,...q}),[repo]);
  const load=useCallback(async (ref:string,target:string)=>{
    if(!ref)return;
    setLoading(true);setError("");
    try{
      const data=await requestJson(request({branch:ref,path:target})) as unknown as View;
      setView(data);setPath(target);setCreateMode(false);setNewPath("");
      setEditing(data.type==="file"?data.content||"":"");
      setMessage(data.type==="file"?"Edit "+data.path:"");
    }catch(e){setError(errorText(e))}
    finally{setLoading(false)}
  },[request]);
  useEffect(()=>{
    let alive=true;
    void (async()=>{
      setLoading(true);
      try{
        const data=await requestJson(request({action:"branches"})) as unknown as Branches;
        if(!alive)return;
        setInfo(data);setBranch(data.defaultBranch);
        setAllowWrites(writesEnabled&&!data.archived);
        await load(data.defaultBranch,"");
      }catch(e){if(alive){setError(errorText(e));setLoading(false)}}
    })();
    return()=>{alive=false};
  },[load,request,writesEnabled]);
  const writeBranch=branch.startsWith("admin/")&&
    branch!==info?.defaultBranch&&!info?.archived;
  const canEdit=allowWrites&&writeBranch;
  const folder=view?.type==="directory"?view.path:
    (view?.path||"").split("/").slice(0,-1).join("/");
  const crumbs=[{label:"Root",path:""}];
  let cursor="";
  for(const part of folder.split("/").filter(Boolean)){
    cursor=cursor?cursor+"/"+part:part;
    crumbs.push({label:part,path:cursor});
  }
  async function operation(body:Record<string,unknown>){
    setSaving(true);setError("");setNotice("");
    try{
      const data=await requestJson("/api/infra/github/files/write",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({repo,...body})
      });
      if(body.action==="branch"){
        const next=String(data.branch);
        setBranch(next);setInfo(old=>old?{...old,
          branches:[{name:next,protected:false},...old.branches]}:old);
        setNotice("Review branch created. Your files will be committed here, not on main.");
        await load(next,path||"");
      }else{
        setNotice("Committed "+String(body.path)+" on "+branch+". Review changes in GitHub before merging.");
        await load(branch,String(body.path));
      }
    }catch(e){setError(errorText(e))}
    finally{setSaving(false)}
  }
  function handleSave(e:FormEvent){
    e.preventDefault();
    if(!canEdit)return;
    const current=view?.type==="file"?view:null;
    const target=createMode?(folder?folder+"/"+newPath.trim():newPath.trim()):current?.path;
    if(!target)return;
    if(!createMode&&(!current?.sha||!current.editable))return;
    void operation({action:"save",branch,path:target,content:editing,
      message:message.trim()||("Update "+target),create:createMode,
      ...(!createMode?{expectedSha:current!.sha}:{})});
  }
  const repoUrl="https://github.com/"+encodeURIComponent(info?.repository?.split("/")[0]||"omarreact")+
    "/"+encodeURIComponent(repo);
  const prUrl=repoUrl+"/compare/"+encodeURIComponent(info?.defaultBranch||"main")+
    "..."+encodeURIComponent(branch)+"?expand=1";
  return <section className="min-w-0 space-y-5">
    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#dce9e0] bg-white p-4">
      <div className="min-w-0">
        <p className="text-xs uppercase tracking-wider text-[#008f64]">Repository</p>
        <h2 className="truncate text-lg font-bold" title={repo}>{repo}</h2>
        <span className="text-xs text-[#66766d]">Files are saved to review branches only.</span>
      </div>
      <div className="flex flex-wrap gap-2">
        <a className={button} href={repoUrl} target="_blank" rel="noopener noreferrer">
          <ExternalLink size={14}/> GitHub</a>
        {writeBranch&&<a className={button} href={prUrl} target="_blank" rel="noopener noreferrer">
          <GitPullRequest size={14}/> Open PR</a>}
      </div>
    </div>

    <div className="grid min-w-0 gap-4 lg:grid-cols-[minmax(240px,350px)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        <div className="rounded-2xl border border-[#dce9e0] bg-white p-4">
          <label className="text-xs font-semibold text-[#456352]">Viewing branch
            <select className={field+" mt-2"} value={branch}
              onChange={e=>{setBranch(e.target.value);void load(e.target.value,"");}}>
              {info?.branches.map(b=><option key={b.name} value={b.name}>
                {b.name}{b.protected?" (protected)":""}
              </option>)}
            </select>
          </label>
          {info?.capped&&<p className="mt-2 text-xs text-amber-700">Only the first 100 branches are shown. GitHub has more branches.</p>}
          {writeBranch&&<p className="mt-2 text-xs text-emerald-700">Review branch · no direct production commit</p>}
          <div className="mt-4 space-y-2 border-t border-[#e0eee5] pt-4">
            <label className="text-xs text-[#456352]">New review branch from {info?.defaultBranch}
              <input className={field+" mt-2"} placeholder="my-feature" maxLength={46}
                value={branchSlug} onChange={e=>setBranchSlug(e.target.value.toLowerCase())}/>
            </label>
            <button type="button" className={button+" w-full"}
              disabled={saving||!allowWrites||branchSlug.length<3}
              onClick={()=>void operation({action:"branch",slug:branchSlug})}>
              <GitBranch size={15}/> Create review branch
            </button>
          </div>
        </div>
        <div className="rounded-2xl border border-[#dce9e0] bg-white p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold">Folders and files</h3>
            <button className={button} type="button" title="Refresh directory" disabled={loading}
              onClick={()=>void load(branch,path)}><RefreshCw size={14}/></button>
          </div>
          <nav aria-label="File breadcrumbs" className="mb-3 flex flex-wrap items-center gap-1 text-xs">
            {crumbs.map((c,i)=><button type="button" key={c.path||"/"}
              className="rounded px-1.5 py-1 text-[#006f4e] underline hover:bg-[#e6f7ee]"
              onClick={()=>void load(branch,c.path)}>{i>0?"/ ":""}{c.label}</button>)}
          </nav>
          {loading&&<p className="flex items-center gap-2 text-xs text-[#66766d]"><Loader2 size={14} className="animate-spin"/> Loading…</p>}
          {view?.type==="directory"&&<ul className="max-h-[440px] space-y-1 overflow-y-auto">
            {view.entries.sort((a,b)=>Number(b.type==="dir")-Number(a.type==="dir")||
                a.name.localeCompare(b.name)).map(entry=><li key={entry.path}>
              <button className="flex w-full min-w-0 items-center gap-2 rounded-lg px-2 py-2 text-left text-sm hover:bg-[#e6f7ee] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00b980]"
                type="button" onClick={()=>void load(branch,entry.path)}>
                {entry.type==="dir"?<FolderClosed size={17} className="shrink-0 text-[#008f64]"/>:
                  <Code2 size={17} className="shrink-0 text-[#66766d]"/>}
                <span className="min-w-0 flex-1 truncate" title={entry.name}>{entry.name}</span>
                <ChevronRight size={14} className="shrink-0"/>
              </button>
            </li>)}
            {view.entries.length===0&&<li className="py-3 text-xs text-[#66766d]">No files in this directory.</li>}
          </ul>}
          {view?.type==="directory"&&view.capped&&
            <p className="mt-3 text-xs text-amber-700">Directory is large; showing at most 1,000 entries. Open GitHub for the full tree.</p>}
          {view?.type==="file"&&<button className="flex items-center gap-2 text-xs text-[#006f4e]" type="button"
            onClick={()=>void load(branch,folder)}><ArrowLeft size={14}/> Return to folder</button>}
        </div>
      </div>

      <div className="min-w-0 space-y-4">
        <div className="rounded-2xl border border-[#dce9e0] bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="min-w-0 break-all text-base font-bold">
              {createMode?"Create a new text file":view?.type==="file"?view.path:
                view?.type==="directory"?"Directory: "+(view.path||"/"):"GitHub file viewer"}
            </h3>
            <button type="button" className={button} disabled={!canEdit}
              onClick={()=>{setCreateMode(true);setEditing("");setNewPath("");setMessage("Create new file");}}>
              <FilePlus2 size={15}/> New file
            </button>
          </div>
          {!canEdit&&<p className="mt-3 flex items-start gap-2 rounded-lg bg-[#fff4e7] p-3 text-xs leading-5 text-[#80542c]">
            <ShieldAlert size={17} className="shrink-0"/>
            {writeBranch?
              "Editing is unavailable until GitHub file writes are enabled by the server or this repository is writable.":
              (!writesEnabled?"GitHub file writes are not enabled. The repository remains read-only until GITHUB_PAT and GITHUB_FILE_WRITES_ENABLED are configured in Vercel. ":"")+
              "Read-only. Create/select an admin/* review branch first. Never edit main directly."}
          </p>}
          {createMode||view?.type==="file"?
            <form onSubmit={handleSave} className="mt-4 space-y-3">
              {createMode&&<label className="block text-xs text-[#456352]">New file path (folders are created automatically)
                <input className={field+" mt-2"} value={newPath}
                  placeholder="components/NewComponent.tsx" maxLength={650}
                  onChange={e=>setNewPath(e.target.value)} required/>
              </label>}
              {!createMode&&view?.type==="file"&&<p className="text-xs text-[#66766d]">
                {view.size.toLocaleString()} bytes · {view.encoding} {view.restricted?"· protected file":""}
              </p>}
              {createMode||view?.type==="file"&&view.editable?
                <textarea className="min-h-[290px] w-full min-w-0 resize-y rounded-xl border border-[#cbded2] bg-[#f9fcfa] p-3 font-mono text-sm leading-6 text-[#101714] outline-none focus:border-[#00b980] sm:min-h-[440px]"
                  spellCheck={false} value={editing} onChange={e=>setEditing(e.target.value)}
                  readOnly={!canEdit||(!createMode&&view?.type==="file"&&!view.editable)}
                  aria-label="File contents"/>:
                <p className="rounded-lg bg-[#f4f8f4] p-5 text-sm text-[#66766d]">This file cannot be previewed or edited here (binary, large, unsupported encoding, or protected configuration).</p>}
              <label className="block text-xs text-[#456352]">Commit message
                <input className={field+" mt-2"} maxLength={180}
                  value={message} onChange={e=>setMessage(e.target.value)} required/>
              </label>
              <div className="flex flex-wrap items-center gap-3">
                <button className={button+" border-[#00b980] bg-[#e6f7ee]"} type="submit"
                  disabled={!canEdit||saving||(!createMode&&view?.type==="file"&&!view.editable)}>
                  {saving?<Loader2 className="animate-spin" size={15}/>:<Save size={15}/>}
                  {saving?"Committing…":"Commit to review branch"}
                </button>
                {createMode&&<button className={button} type="button"
                  onClick={()=>{setCreateMode(false);setEditing(view?.type==="file"?view.content||"":"");}}>
                  Cancel
                </button>}
              </div>
            </form>:
            <p className="mt-5 text-sm text-[#66766d]">Select a file to preview its contents. Create a review branch to make changes.</p>
          }
        </div>
        {error&&<p role="alert" className="rounded-xl border border-rose-300 bg-rose-50 p-4 text-sm text-rose-700">{error}</p>}
        {notice&&<p role="status" className="flex gap-2 rounded-xl border border-emerald-300 bg-emerald-50 p-4 text-sm text-[#24583e]"><CheckCircle2 size={18} className="shrink-0"/>{notice}</p>}
      </div>
    </div>
  </section>;
}
