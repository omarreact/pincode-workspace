import { useCallback, useEffect, useState } from "react";
import { Bell, RefreshCw } from "lucide-react";
type Notice = { id: string; type: string; tenantId: string; projectId: string; deliverableId: string;
  createdAt: number; readAt?: number | null };
export default function NotificationCenter() {
  const [items, setItems] = useState<Notice[]>([]);
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const reload=useCallback(async()=>{
    try {
      const r=await fetch("/api/infra/agency/notifications",{cache:"no-store"});
      const j=await r.json();
      if(!r.ok)throw new Error(j.error||"Notifications unavailable");
      setItems(j.notifications||[]); setError("");
    } catch(e){setError(e instanceof Error?e.message:"Notifications unavailable");}
  },[]);
  useEffect(()=>{void reload();},[reload]);
  async function mark(item:Notice){
    setBusy(true);
    try {
      const r=await fetch("/api/infra/agency/notifications",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({id:item.id})});
      const j=await r.json();
      if(!r.ok)throw new Error(j.error||"Cannot mark notification read");
      await reload();
    }catch(e){setError(e instanceof Error?e.message:"Update failed");}
    finally{setBusy(false);}
  }
  return <section className="min-w-0 rounded-2xl border border-[#315a43] bg-[#15251c] p-5 text-white">
    <div className="flex items-center justify-between gap-3"><h2 className="flex items-center gap-2 font-semibold"><Bell size={18}/> Notifications
      <span className="rounded-full bg-[#00b980] px-2 py-0.5 text-xs text-[#0d4033]">{items.filter(x=>!x.readAt).length}</span></h2>
      <button aria-label="Refresh notifications" disabled={busy} onClick={()=>void reload()} className="rounded-lg border border-[#355e45] p-2"><RefreshCw size={15}/></button></div>
    {error&&<p role="alert" className="mt-3 text-sm text-amber-200">{error}</p>}
    <div className="mt-4 max-h-56 space-y-2 overflow-y-auto">
      {!items.length&&<p className="text-sm text-[#a8bfaf]">No notifications yet.</p>}
      {items.map(item=><div key={item.id} className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg bg-[#0d1b15] p-3 text-xs">
        <span className="min-w-0 break-words"><strong>{item.type.replaceAll("_"," ")}</strong><span className="ml-2 text-[#a8bfaf]">{item.tenantId} · {new Date(item.createdAt).toLocaleString()}</span></span>
        {!item.readAt&&<button disabled={busy} onClick={()=>void mark(item)} className="text-[#75e7bf] underline">Mark read</button>}
      </div>)}
    </div>
  </section>;
}
