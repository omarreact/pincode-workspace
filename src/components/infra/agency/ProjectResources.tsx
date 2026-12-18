import { useCallback, useEffect, useState } from "react";
import type { AgencyRole, Project } from "@/server/infra/types/agency";
import { requestJson } from "@/lib/infra/client-api";
import { useAdminAction } from "@/components/infra/hooks/useAdminAction";
type Asset = { id: string; name: string; url: string };
type Member = { uid: string; role: string; active: boolean };
const field="mt-2 w-full min-w-0 rounded-xl border border-emerald-700/40 bg-[#081512] p-3 text-sm text-white";
const button="min-h-11 rounded-xl border border-emerald-700/40 px-4 py-3 text-sm text-emerald-200 disabled:opacity-40";
export default function ProjectResources({project,role}:{project:Project;role:AgencyRole}) {
  const {busy,error,message,run}=useAdminAction();
  const [assets,setAssets]=useState<Asset[]>([]);
  const [members,setMembers]=useState<Member[]>([]);
  const [loadError,setLoadError]=useState("");
  const [uid,setUid]=useState("");
  const [confirmation,setConfirmation]=useState("");
  const [ref,setRef]=useState("");
  const [deployConfirmation,setDeployConfirmation]=useState("");
  const [approvals,setApprovals]=useState(1);
  const [protectConfirmation,setProtectConfirmation]=useState("");
  const ids={tenantId:project.tenantId,projectId:project.id};
  const reload=useCallback(async()=>{
    const query=new URLSearchParams({tenantId:project.tenantId,projectId:project.id});
    const results=await Promise.allSettled([
      requestJson<{assets:Asset[]}>("/api/infra/agency/projects/figma?"+query).then(data=>setAssets(data.assets)),
      ...(role==="admin"?[requestJson<{members:Member[]}>("/api/infra/agency/projects/members?"+query).then(data=>setMembers(data.members))]:[]),
    ]);
    setLoadError(results.filter(result=>result.status==="rejected").map(result=>result.status==="rejected"?String(result.reason instanceof Error?result.reason.message:"Project resources unavailable"):"").join(" · "));
  },[project.tenantId,project.id,role]);
  useEffect(()=>{void reload();const refresh=()=>void reload();window.addEventListener("pincode:figma-updated",refresh);window.addEventListener("pincode:members-updated",refresh);return()=>{window.removeEventListener("pincode:figma-updated",refresh);window.removeEventListener("pincode:members-updated",refresh);};},[reload]);
  return <div className="space-y-5 border-t border-emerald-900/50 pt-5">
    <div className="flex items-center justify-between gap-3"><h3 className="font-semibold">Design assets & project resources</h3><button type="button" className="text-xs text-emerald-300 underline" onClick={()=>void reload()}>Refresh resources</button></div>
    {loadError&&<p role="alert" className="text-sm text-amber-200">{loadError}</p>}
    {error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
    {message&&<p role="status" className="text-sm text-emerald-200">{message}</p>}
    {!assets.length?<p className="text-sm text-slate-400">No design assets loaded.</p>:<ul className="space-y-2">{assets.map(asset=><li key={asset.id}><a className="break-all text-sm text-emerald-300 underline" target="_blank" rel="noopener noreferrer" href={/^https:\/\/(www\.)?figma\.com\//.test(asset.url)?asset.url:undefined}>{asset.name}</a></li>)}</ul>}
    {role==="admin"&&<details className="rounded-xl border border-emerald-900/50 p-4"><summary className="cursor-pointer text-sm font-semibold">Project members & access removal</summary>
      <ul className="my-3 space-y-2 text-xs">{members.map(member=><li key={member.uid} className="break-all">{member.uid} · {member.role} · {member.active?"Active":"Revoked"}</li>)}</ul>
      <form className="space-y-3" onSubmit={event=>{event.preventDefault();if(confirmation!=="REMOVE"||!uid)return;void run("/api/infra/agency/unassign",{...ids,uid},"Project access revoked.",async()=>{setUid("");setConfirmation("");await reload();});}}>
        <label className="block text-xs">Member to remove<select required className={field} value={uid} onChange={event=>{setUid(event.target.value);setConfirmation("");}}><option value="">Choose a member</option>{members.filter(member=>member.active&&member.role!=="admin").map(member=><option key={member.uid} value={member.uid}>{member.uid} ({member.role})</option>)}</select></label>
        <label className="block text-xs">Type REMOVE to confirm<input className={field} value={confirmation} onChange={event=>setConfirmation(event.target.value)}/></label>
        <button type="submit" className={button} disabled={busy||!uid||confirmation!=="REMOVE"}>Remove project access</button>
      </form>
    </details>}
    {(role==="admin"||role==="developer")&&project.vercelProjectId&&<details className="rounded-xl border border-emerald-900/50 p-4"><summary className="cursor-pointer text-sm font-semibold">Request a preview deployment</summary>
      <form className="mt-3 space-y-3" onSubmit={event=>{event.preventDefault();if(deployConfirmation!=="PREVIEW")return;void run("/api/infra/agency/projects/preview-deploy",{...ids,ref},"Preview deployment requested. Refresh the project to inspect provider updates.",()=>{setDeployConfirmation("");});}}>
        <label className="block text-xs">Non-production branch<input className={field} required maxLength={200} value={ref} onChange={event=>setRef(event.target.value)}/></label>
        <label className="block text-xs">Type PREVIEW to confirm<input className={field} value={deployConfirmation} onChange={event=>setDeployConfirmation(event.target.value)}/></label>
        <button type="submit" className={button} disabled={busy||deployConfirmation!=="PREVIEW"}>Deploy preview branch</button>
      </form>
    </details>}
    {role==="admin"&&project.githubRepo&&<details className="rounded-xl border border-emerald-900/50 p-4"><summary className="cursor-pointer text-sm font-semibold">Require branch reviews</summary>
      <form className="mt-3 space-y-3" onSubmit={event=>{event.preventDefault();if(protectConfirmation!=="PROTECT")return;void run("/api/infra/agency/projects/branch-protection",{...ids,requiredApprovals:approvals},"Default-branch review protection updated.",()=>setProtectConfirmation(""));}}>
        <p className="text-xs text-slate-300">Existing status checks and push restrictions are retained. Review approval counts cannot be reduced through this action.</p>
        <label className="block text-xs">Required approvals<input type="number" min={1} max={6} className={field} value={approvals} onChange={event=>setApprovals(Number(event.target.value))}/></label>
        <label className="block text-xs">Type PROTECT to confirm<input className={field} value={protectConfirmation} onChange={event=>setProtectConfirmation(event.target.value)}/></label>
        <button type="submit" className={button} disabled={busy||protectConfirmation!=="PROTECT"}>Require branch reviews</button>
      </form>
    </details>}
  </div>;
}
