import { useCallback, useEffect, useRef, useState } from "react";
import ProjectActions from "@/components/infra/agency/ProjectActions";
import DeliverableBoard from "@/components/infra/agency/DeliverableBoard";
import NotificationCenter from "@/components/infra/agency/NotificationCenter";
import { requestJson } from "@/lib/infra/client-api";
import type { AgencyRole, Project } from "@/server/infra/types/agency";
type Tenant = { id: string; name: string };
/**
 * Real-time chat signs into Firebase in the browser and streams from Firestore, which the
 * workspace security policy does not allow, so chat stays on the old admin app for now.
 */
export default function ProjectWorkspace({ role }: { role: AgencyRole }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [tenantId, setTenantId] = useState(role === "admin" ? "pincode" : "");
  const [tenants, setTenants] = useState<Tenant[]>(role === "admin" ? [{id:"pincode",name:"PINCODE IT"}] : []);
  const [current, setCurrent] = useState("");
  const [tenantError, setTenantError] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [refresh, setRefresh] = useState(0);
  const version = useRef(0);
  useEffect(() => {
    const controller = new AbortController();
    async function loadTenants() {
      try {
        let values: Tenant[] = [];
        if (role === "admin") {
          values = [{ id:"pincode", name:"PINCODE IT" }];
          // The API deliberately caps inventory at 500. Traverse every page it exposes.
          for (let page=1; page<=10; page++) {
            const data = await requestJson<{ clients: Tenant[]; total: number }>(`/api/infra/agency/clients?pageSize=50&page=${page}`, {signal:controller.signal});
            values.push(...data.clients);
            if (page*50>=data.total) break;
          }
        } else values = (await requestJson<{tenants:Tenant[]}>("/api/infra/agency/my-tenants",{signal:controller.signal})).tenants;
        if (controller.signal.aborted) return;
        values = [...new Map(values.map(item=>[item.id,item])).values()];
        setTenants(values); setTenantError("");
        setTenantId(old=>values.some(item=>item.id===old)?old:values[0]?.id||"");
      } catch (cause) { if (!controller.signal.aborted) setTenantError(cause instanceof Error ? cause.message : "Organizations unavailable"); }
    }
    void loadTenants();
    return () => controller.abort();
  }, [role,refresh]);
  const loadProjects = useCallback(async () => {
    const requestVersion = ++version.current;
    if (!tenantId) { setProjects([]); setLoading(false); return; }
    setLoading(true);
    try {
      const data = await requestJson<{projects:Project[]}>("/api/infra/agency/projects?"+new URLSearchParams({tenantId}));
      if (requestVersion!==version.current) return;
      setProjects(data.projects); setError("");
      setCurrent(old=>data.projects.some(item=>item.id===old)?old:"");
    } catch (cause) { if (requestVersion===version.current) { setProjects([]); setError(cause instanceof Error?cause.message:"Projects unavailable"); } }
    finally { if (requestVersion===version.current) setLoading(false); }
  },[tenantId]);
  useEffect(()=>{void loadProjects();return()=>{version.current++;};},[loadProjects,refresh]);
  const project = projects.find(item=>item.id===current);
  return <section className="responsive-project-workspace mt-8 min-w-0 space-y-5">
    <div className="flex min-w-0 flex-wrap items-end gap-4">
      <label className="block w-full min-w-0 flex-1 text-xs text-emerald-200 sm:w-auto">Organization
        <select className="mt-1 block w-full min-w-0 rounded-lg border border-emerald-700/50 bg-[#081512] p-3 text-white" value={tenantId} onChange={event=>{version.current++;setTenantId(event.target.value);setProjects([]);setCurrent("");}}>
          {!tenants.length&&<option value="">No assigned organizations</option>}{tenants.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <label className="block w-full min-w-0 flex-1 text-xs text-emerald-200 sm:w-auto">Assigned project
        <select disabled={loading} className="mt-1 block w-full min-w-0 rounded-lg border border-emerald-700/50 bg-[#081512] p-3 text-white" value={current} onChange={event=>setCurrent(event.target.value)}>
          <option value="">{loading?"Loading projects…":"Select a project"}</option>{projects.map(item=><option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>
      <button type="button" disabled={loading} onClick={()=>setRefresh(value=>value+1)} className="min-h-11 rounded-lg border border-emerald-700/50 px-4 py-3 text-xs text-emerald-200">Refresh workspace</button>
    </div>
    {loading&&<p role="status" className="text-sm text-emerald-200">Loading projects…</p>}
    {(error||tenantError)&&<p role="alert" className="rounded-lg bg-red-950/50 p-4 text-red-200">{[tenantError,error].filter(Boolean).join(" · ")}</p>}
    {!loading&&!error&&tenantId&&!projects.length&&<p className="rounded-xl border border-dashed border-emerald-700/50 p-5 text-sm text-slate-300">No projects are assigned in this organization.</p>}
    {project&&<div className="min-w-0 rounded-2xl border border-emerald-900/50 bg-[#111d20] p-4 sm:p-5">
      <h2 className="text-xl font-semibold">{project.name}</h2><p className="mt-2 break-words text-sm text-slate-300">{project.state} · {project.domain||"No domain configured"}</p>
      {project.provisioningStatus!=="ready"&&<p className="mt-2 text-xs text-amber-300">{project.provisioningStatus}</p>}
      {project.latestDeployment?.url&&<a rel="noopener noreferrer" target="_blank" className="mt-3 block break-all text-sm text-emerald-300 underline" href={"https://"+project.latestDeployment.url}>Latest deployment</a>}
    </div>}
    {project&&<ProjectActions key={`${tenantId}:${project.id}`} project={project} role={role} onUpdated={loadProjects}/>}
    {project&&<DeliverableBoard key={`deliverable-${tenantId}:${project.id}`} project={project} role={role}/>}
    <div id="notifications" className="min-w-0 scroll-mt-24"><NotificationCenter/></div>
    {project&&<p className="rounded-xl border border-amber-600/40 bg-[#111d20] p-4 text-sm text-amber-200">Real-time project chat is still on the old admin app (admin.pincodeit.com/admin/agency-os) while this workspace&apos;s security policy blocks the Firebase connection it needs.</p>}
  </section>;
}
