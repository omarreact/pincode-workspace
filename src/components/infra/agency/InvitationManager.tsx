import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Copy, UserPlus, RefreshCw } from "lucide-react";

type Invite = { id: string; email: string; role: string; status: string; expiresAt: number };
const field="min-w-0 rounded-lg border border-[#315b46] bg-[#0d1b15] px-3 py-3 text-sm text-white";
export default function InvitationManager({tenantId,projectId}:{tenantId:string;projectId:string}){
  const [email,setEmail]=useState("");
  const [role,setRole]=useState("client");
  const [link,setLink]=useState("");
  const [items,setItems]=useState<Invite[]>([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const reload=useCallback(async()=>{
    try{
      const url="/api/infra/agency/invitations?"+new URLSearchParams({tenantId,projectId});
      const res=await fetch(url,{cache:"no-store"});const json=await res.json();
      if(!res.ok)throw new Error(json.error||"Invitations unavailable");
      setItems(json.invitations||[]);
    }catch(e){setError(e instanceof Error?e.message:"Unable to list invitations");}
  },[tenantId,projectId]);
  useEffect(()=>{void reload();},[reload]);
  async function mutate(body:unknown){
    const response=await fetch("/api/infra/agency/invitations",{method:"POST",credentials:"same-origin",
      headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
    const data=await response.json();
    if(!response.ok)throw new Error(data.error||"Invitation request failed");
    return data;
  }
  async function issue(e:FormEvent){
    e.preventDefault();setBusy(true);setError("");setLink("");
    try{
      const data=await mutate({action:"issue",tenantId,projectId,email,role});
      setLink(data.inviteUrl);setEmail("");await reload();
    }catch(e){setError(e instanceof Error?e.message:"Cannot invite user");}
    finally{setBusy(false);}
  }
  async function revoke(id:string){
    setBusy(true);setError("");
    try{await mutate({action:"revoke",id});await reload();}
    catch(e){setError(e instanceof Error?e.message:"Cannot revoke invitation");}
    finally{setBusy(false);}
  }
  return <section className="mt-6 min-w-0 space-y-3 border-t border-emerald-900/50 pt-6">
    <h3 className="flex items-center gap-2 font-semibold"><UserPlus size={18}/> Invite a verified Firebase user</h3>
    <p className="text-xs text-[#a8bfaf]">Generates a one-time 48-hour invitation link for an existing verified Firebase Auth account. It is not emailed automatically. Share it through a trusted channel.</p>
    <form onSubmit={e=>void issue(e)} className="responsive-form-grid grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_auto_auto]">
      <input type="email" required aria-label="Invite email" placeholder="verified.user@example.com" className={field}
        value={email} onChange={e=>setEmail(e.target.value)}/>
      <select aria-label="Invitation role" className={field} value={role} onChange={e=>setRole(e.target.value)}>
        <option value="client">Client</option><option value="developer">Developer</option>
        <option value="designer">Designer</option><option value="project_manager">Project manager</option>
      </select>
      <button disabled={busy} className="rounded-xl bg-[#00b980] px-4 font-bold text-[#0d4033] disabled:opacity-50">Generate invitation</button>
    </form>
    {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
    {link&&<div role="status" className="min-w-0 rounded-xl border border-[#315b46] p-3">
      <p className="mb-2 text-xs font-bold text-[#75e7bf]">Copy now — the secure link is shown only once</p>
      <div className="flex flex-wrap items-center gap-2"><input readOnly aria-label="Invitation link" className={field+" min-w-0 flex-1"} value={link}/>
        <button type="button" className="rounded-lg bg-[#00b980] p-3 text-[#0d4033]"
          onClick={()=>void navigator.clipboard.writeText(link)} aria-label="Copy invitation URL"><Copy size={18}/></button></div>
    </div>}
    <div className="flex justify-between"><p className="text-xs text-[#a8bfaf]">Recent invitations</p>
      <button type="button" aria-label="Refresh invitations" onClick={()=>void reload()}><RefreshCw size={15}/></button></div>
    {items.map(item=><div key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0d1b15] p-3 text-xs">
      <span>{item.email} · {item.role} · {item.status} · {new Date(item.expiresAt).toLocaleDateString()}</span>
      {item.status==="pending"&&<button disabled={busy} type="button" className="text-amber-200 underline"
        onClick={()=>void revoke(item.id)}>Revoke</button>}
    </div>)}
  </section>;
}
