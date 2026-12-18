import {useCallback,useEffect,useRef,useState} from "react";
import {CloudUpload,Copy,ExternalLink,ImageIcon,PlayCircle,RefreshCw,ShieldCheck} from "lucide-react";
type Kind="image"|"video";
type Scope="admin"|"landbd";
type Asset={
  id:string;publicId:string;url:string;resourceType:Kind;bytes:number;format:string;
  width:number|null;height:number|null;duration:number|null;createdAt:string;
};
type ListResult={items:Asset[];cursor:string|null;scope:Scope;error?:string};
type Signed={
  cloudName:string;apiKey:string;kind:Kind;uploadUrl:string;
  params:Record<string,string>;expiresWithinSeconds:number;
};
const MAX_IMAGE=15*1024*1024,MAX_VIDEO=75*1024*1024;
const accepted:Record<Kind,string[]>={
  image:["image/jpeg","image/png","image/webp","image/avif"],
  video:["video/mp4","video/webm","video/quicktime"],
};
function humanBytes(bytes:number){
  if(!Number.isFinite(bytes)||bytes<0)return "Unknown size";
  return bytes>=1048576?(bytes/1048576).toFixed(1)+" MB":Math.round(bytes/1024)+" KB";
}
const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#41634c] bg-[#173326] px-4 py-2 text-sm font-semibold text-[#e7f5ed] transition hover:border-[#00b980] disabled:opacity-50";
export default function MediaLibrary({configured,canUpload}:{configured:boolean;canUpload:boolean}){
  const [scope,setScope]=useState<Scope>("admin");
  const [kind,setKind]=useState<Kind>("image"),[items,setItems]=useState<Asset[]>([]);
  const [cursor,setCursor]=useState<string|null>(null);
  const [loading,setLoading]=useState(false),[uploading,setUploading]=useState(false);
  const [progress,setProgress]=useState(0),[error,setError]=useState("");
  const [notice,setNotice]=useState(""),[copied,setCopied]=useState("");
  const fileRef=useRef<HTMLInputElement>(null);
  const requestId=useRef(0);
  const reload=useCallback(async (type:Kind,next?:string)=>{
    if(!configured)return;
    const current=++requestId.current;
    setLoading(true);setError("");
    try{
      const params=new URLSearchParams({kind:type,scope,...(next?{cursor:next}:{})});
      const response=await fetch("/api/infra/media/list?"+params,{
        cache:"no-store",credentials:"same-origin",
      });
      const data=await response.json() as ListResult;
      if(!response.ok)throw new Error(data.error||"Media inventory unavailable");
      if(current!==requestId.current)return;
      setItems(old=>next?[...old,...data.items.filter(v=>!old.some(x=>x.id===v.id))]:data.items);
      setCursor(data.cursor);
    }catch(e){
      if(current===requestId.current)setError(e instanceof Error?e.message:"Media inventory unavailable");
    }finally{if(current===requestId.current)setLoading(false)}
  },[configured,scope]);
  useEffect(()=>{
    setItems([]);setCursor(null);setNotice("");
    void reload(kind);
    return()=>{requestId.current++};
  },[kind,scope,reload]);
  async function upload(file:File){
    if(!canUpload||scope!=="admin")return;
    if(!accepted[kind].includes(file.type)){
      setError("Only supported "+kind+" formats can be uploaded");return;
    }
    const sizeLimit=kind==="image"?MAX_IMAGE:MAX_VIDEO;
    if(file.size<=0||file.size>sizeLimit){
      setError("Maximum "+kind+" size: "+humanBytes(sizeLimit));return;
    }
    setUploading(true);setProgress(0);setError("");setNotice("");
    try{
      const res=await fetch("/api/infra/media/sign",{
        method:"POST",credentials:"same-origin",
        headers:{"Content-Type":"application/json"},body:JSON.stringify({kind}),
      });
      const signed=await res.json() as Signed&{error?:string};
      if(!res.ok)throw new Error(signed.error||"Upload signing is unavailable");
      if(!signed.uploadUrl.startsWith("https://api.cloudinary.com/v1_1/"))
        throw new Error("Unexpected media destination");
      const form=new FormData();
      form.append("file",file,file.name);
      for(const [key,value] of Object.entries(signed.params))form.append(key,value);
      form.append("api_key",signed.apiKey);
      const xhr=new XMLHttpRequest();
      const result=await new Promise<{secure_url?:string;error?:{message?:string}}> ((resolve,reject)=>{
        xhr.open("POST",signed.uploadUrl,true);
        xhr.timeout=120000;
        xhr.upload.onprogress=e=>{
          if(e.lengthComputable)setProgress(Math.floor(100*e.loaded/e.total));
        };
        xhr.onload=()=>{
          let response:{secure_url?:string;error?:{message?:string}};
          try{response=JSON.parse(xhr.responseText)}catch{return reject(new Error("Unexpected upload response"))}
          if(xhr.status<200||xhr.status>=300)return reject(new Error(response.error?.message||"Cloudinary upload failed"));
          resolve(response);
        };
        xhr.onerror=()=>reject(new Error("Network error during media upload"));
        xhr.ontimeout=()=>reject(new Error("Media upload timed out"));
        xhr.send(form);
      });
      if(!result.secure_url?.startsWith("https://res.cloudinary.com/"))
        throw new Error("Upload did not return a verified Cloudinary URL");
      setNotice("Upload complete. Your asset is in Cloudinary.");
      setProgress(100);
      if(fileRef.current)fileRef.current.value="";
      await reload(kind);
    }catch(e){setError(e instanceof Error?e.message:"Upload failed")}
    finally{setUploading(false)}
  }
  async function copy(url:string,id:string){
    try{await navigator.clipboard.writeText(url);setCopied(id)}
    catch{setError("Unable to copy URL; open the asset instead")}
  }
  return <div className="mt-7 space-y-5">
    {!configured&&<div role="status" className="rounded-xl border border-amber-500/40 bg-amber-900/20 p-5 text-sm text-amber-100">
      Cloudinary is not connected. Configure <code>CLOUDINARY_CLOUD_NAME</code>,
      <code> CLOUDINARY_API_KEY</code> and <code> CLOUDINARY_API_SECRET</code> in Vercel.</div>}
    {configured&&!canUpload&&scope==="admin"&&<p role="status" className="rounded-xl border border-[#54714a] bg-[#152719] p-4 text-sm text-[#c7deb4]">
      Read-only mode. Media uploads are protected by server-side write controls and must be enabled separately.</p>}
    <section className="rounded-xl border border-[#355d44] bg-[#14241c] p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#a8bfaf]">Project media</p>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Select media project">
        {([
          {id:"admin",label:"PINCODE IT"},
          {id:"landbd",label:"LandBD"},
        ] as const).map(s=><button key={s.id} type="button" aria-pressed={scope===s.id}
          className={"min-h-11 rounded-xl px-5 text-sm font-semibold "+(scope===s.id?
            "bg-[#00b980] text-[#0d4033]":"border border-[#355d44] text-[#d1e5d8] hover:border-[#00b980]")}
          onClick={()=>{if(scope!==s.id){setKind("image");setScope(s.id);setCopied("");}}}>
          {s.label}</button>)}
      </div>
      <p className="mt-3 text-xs leading-5 text-[#b6d0c2]">
        {scope==="landbd"?
          "Read-only images under landbd/ in this Cloudinary account. Assets in another Cloudinary account are not available here.":
          "Manage images and videos under pincodeit/admin-media/. Other projects' media is never overwritten."}
      </p>
    </section>
    <div className="flex flex-wrap items-center justify-between gap-3">
      {scope==="admin"&&<div className="inline-flex rounded-xl border border-[#355d44] bg-[#14241c] p-1" role="group" aria-label="Media type">
        {(["image","video"] as const).map(value=><button key={value} type="button"
          aria-pressed={kind===value} onClick={()=>setKind(value)}
          className={"min-h-11 rounded-lg px-5 text-sm font-semibold "+(kind===value?
            "bg-[#00b980] text-[#0d4033]":"text-[#b6d0c2] hover:bg-[#21432d]")}>
          {value==="image"?"Images":"Videos"}</button>)}
      </div>}
      <div className="flex min-w-0 flex-wrap gap-2">
        <button type="button" disabled={!configured||loading||uploading} className={button}
          onClick={()=>void reload(kind)}><RefreshCw size={16} className={loading?"animate-spin":""}/> Refresh</button>
        {scope==="admin"&&<label className={button+" cursor-pointer "+(!canUpload||uploading?"opacity-50":"")}>
          <CloudUpload size={16}/>{uploading?"Uploading "+progress+"%":"Upload "+kind}
          <input ref={fileRef} className="sr-only" type="file" disabled={!canUpload||uploading}
            accept={accepted[kind].join(",")} onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);}}/>
        </label>}
      </div>
    </div>
    {uploading&&<div aria-label="Upload progress" className="h-2 overflow-hidden rounded bg-[#30533d]">
      <div className="h-full bg-[#00b980] transition-all" style={{width:progress+"%"}}/>
    </div>}
    {notice&&<p role="status" className="rounded-xl border border-emerald-700/40 bg-emerald-900/30 p-3 text-sm text-emerald-100">{notice}</p>}
    {error&&<p role="alert" className="rounded-xl border border-rose-700/40 bg-rose-900/20 p-3 text-sm text-rose-100">{error}</p>}
    <div className="grid min-w-0 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {items.map(item=><article key={item.id} className="min-w-0 overflow-hidden rounded-2xl border border-[#315743] bg-[#15271d]">
        <div className="grid aspect-video place-items-center overflow-hidden bg-[#0c1811]">
          {item.resourceType==="image"?
            <img src={item.url} alt={item.publicId.split("/").pop()||"Cloudinary image"}
              loading="lazy" className="h-full w-full object-contain"/>:
            <video src={item.url} preload="metadata" controls playsInline
              className="h-full w-full object-contain"/>}
        </div>
        <div className="space-y-3 p-4">
          <p className="truncate text-sm font-semibold" title={item.publicId}>{item.publicId.split("/").pop()}</p>
          <p className="text-xs text-[#a9c3b2]">{item.format.toUpperCase()} · {humanBytes(item.bytes)}
            {item.width&&item.height?" · "+item.width+"×"+item.height:""}</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={button} onClick={()=>void copy(item.url,item.id)}>
              <Copy size={14}/>{copied===item.id?"Copied":"Copy URL"}</button>
            <a className={button} href={item.url} target="_blank" rel="noopener noreferrer">
              <ExternalLink size={14}/> Open
            </a>
          </div>
        </div>
      </article>)}
    </div>
    {!loading&&!error&&configured&&items.length===0&&<div className="rounded-2xl border border-dashed border-[#355d44] p-10 text-center">
      {kind==="image"?<ImageIcon size={31} className="mx-auto text-[#75e7bf]"/>:
        <PlayCircle size={31} className="mx-auto text-[#75e7bf]"/>}
      <p className="mt-3 text-sm text-[#b3cbbc]">No {kind}s in the {scope==="admin"?"PINCODE IT":"LandBD"} media folder for this Cloudinary account.</p>
    </div>}
    {cursor&&<button className={button} disabled={loading} type="button" onClick={()=>void reload(kind,cursor)}>
      {loading?"Loading…":"Load more"}</button>}
    <p className="flex gap-2 text-xs leading-5 text-[#9bb6a7]"><ShieldCheck size={16} className="shrink-0"/>
      The Cloudinary API secret stays on the Vercel server. LandBD browsing is read-only. Uploads use a short-lived, administrator-authorized signature,
      restricted formats and unique asset IDs. This library is for public-facing media, not private client documents.
    </p>
  </div>;
}
