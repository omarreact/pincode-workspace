import { useCallback, useEffect, useState } from "react";
import { UserPlus, RefreshCw } from "lucide-react";

type Invite = { id: string; email: string; role: string; status: string; expiresAt: number };
export default function InvitationManager({tenantId,projectId}:{tenantId:string;projectId:string}){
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
  async function revoke(id:string){
    setBusy(true);setError("");
    try{await mutate({action:"revoke",id});await reload();}
    catch(e){setError(e instanceof Error?e.message:"Cannot revoke invitation");}
    finally{setBusy(false);}
  }
  return <section className="mt-6 min-w-0 space-y-3 border-t border-emerald-900/50 pt-6">
    <h3 className="flex items-center gap-2 font-semibold"><UserPlus size={18}/> Invitations</h3>
    <p className="text-xs text-[#a8bfaf]">New invitations were retired with the old staff and client portals. Add people on the Team page instead. You can still revoke pending invitations below.</p>
    {error&&<p role="alert" className="text-sm text-amber-200">{error}</p>}
    <div className="flex justify-between"><p className="text-xs text-[#a8bfaf]">Recent invitations</p>
      <button type="button" aria-label="Refresh invitations" onClick={()=>void reload()}><RefreshCw size={15}/></button></div>
    {items.map(item=><div key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0d1b15] p-3 text-xs">
      <span>{item.email} · {item.role} · {item.status} · {new Date(item.expiresAt).toLocaleDateString()}</span>
      {item.status==="pending"&&<button disabled={busy} type="button" className="text-amber-200 underline"
        onClick={()=>void revoke(item.id)}>Revoke</button>}
    </div>)}
  </section>;
}
