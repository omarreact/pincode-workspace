import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import type { AgencyRole, Project, ProjectStage } from "@/server/infra/types/agency";
import { allowedProjectStages } from "@/server/infra/agency/project-policy";
import { taskTransitions } from "@/server/infra/agency/operations-schema";
import ProjectResources from "./ProjectResources";
import { requestJson } from "@/lib/infra/client-api";
import InvitationManager from "@/components/infra/agency/InvitationManager";

type Task = { id: string; title: string; assignedTo?: string | null; dueAt?: number | null; revision: number; canUpdate?: boolean; status: "todo" | "in_progress" | "review" | "done" };
const input = "w-full min-w-0 rounded-xl border border-emerald-700/40 bg-[#081512] p-3 text-sm text-white";
async function action(path: string, data: unknown) {
  const res = await fetch(path, { method: "POST", credentials: "same-origin",
    headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
  const json = await res.json();
  if (!res.ok) throw new Error(json.error || "Operation rejected");
  return json;
}
export default function ProjectActions({ project, role, onUpdated }: { project: Project; role: AgencyRole; onUpdated: () => Promise<void> }) {
  const tenantId = project.tenantId, projectId = project.id;
  const pending = useRef(false);
  const [taskError, setTaskError] = useState("");
  const [taskLoading, setTaskLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [email, setEmail] = useState("");
  const [assignRole, setAssignRole] = useState<"developer" | "designer" | "client">("developer");
  const [newTask, setNewTask] = useState("");
  const [assignedTo, setAssignedTo] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [tasks, setTasks] = useState<Task[]>([]);
  const [nextStage, setNextStage] = useState<ProjectStage>("In Development");
  const [figmaName, setFigmaName] = useState("");
  const [figmaUrl, setFigmaUrl] = useState("");
  const [envKey, setEnvKey] = useState("");
  const [envValue, setEnvValue] = useState("");
  const loadTasks = useCallback(async () => {
    if (role === "client") return;
    setTaskLoading(true);
    try {
      const data = await requestJson<{ tasks: Task[] }>("/api/infra/agency/projects/tasks?" + new URLSearchParams({ tenantId, projectId }));
      setTasks(data.tasks); setTaskError("");
    } catch (error) { setTaskError(error instanceof Error ? error.message : "Tasks unavailable"); }
    finally { setTaskLoading(false); }
  }, [tenantId, projectId, role]);
  useEffect(() => { void loadTasks(); }, [loadTasks]);

  async function submit(e: FormEvent, endpoint: string, payload: unknown, success: () => void | Promise<void> = () => {}) {
    e.preventDefault();
    if (pending.current) return;
    pending.current = true; setBusy(true); setMessage("");
    try { await action(endpoint, payload); await success(); setMessage("Saved successfully."); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Request failed"); }
    finally { pending.current = false; setBusy(false); }
  }
  if (role === "client") return <p className="min-w-0 rounded-xl bg-[#111d20] p-4 text-sm text-slate-300">Project milestones are read-only. Review deliverable versions below to approve them or request changes.</p>;

  const choices = allowedProjectStages(project.state, role);
  const selectedStage = choices.includes(nextStage) ? nextStage : choices[0] || "";
  return <section className="space-y-6 rounded-2xl border border-emerald-900/50 bg-[#111d20] p-5">
    <h2 className="text-xl font-bold">Project actions</h2>
    {message && <p role="status" className="rounded-lg bg-emerald-900/30 p-3 text-sm">{message}</p>}
    <div>
      <h3 className="mb-3 font-semibold">Lifecycle stage</h3>
      <form onSubmit={e => void submit(e, "/api/infra/agency/projects/stage",
        { tenantId, projectId, nextStage: selectedStage },
        onUpdated)} className="flex min-w-0 flex-wrap gap-2">
        <select className={input} aria-label="Next lifecycle stage" value={selectedStage} disabled={!choices.length||busy} onChange={e=>setNextStage(e.target.value as ProjectStage)}>
          {!choices.length&&<option value="">No transition available for your role</option>}
          {choices.map(stage => <option key={stage} value={stage}>{stage}</option>)}
        </select>
        <button disabled={busy || !selectedStage} className="rounded-xl bg-emerald-500 p-3 text-sm font-bold text-emerald-950 disabled:opacity-40">Advance stage</button>
      </form>
    </div>
    {role === "admin" && <div className="border-t border-emerald-900/50 pt-5">
      <h3 className="mb-3 font-semibold">Assign existing Firebase team member</h3>
      <form onSubmit={e=>void submit(e, "/api/infra/agency/assign",
        { tenantId, projectId, email, role: assignRole }, () => {setEmail("");window.dispatchEvent(new Event("pincode:members-updated"));})}
        className="responsive-form-grid grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_auto_auto]">
        <input type="email" required placeholder="teammate@example.com" className={input} value={email} onChange={e=>setEmail(e.target.value)}/>
        <select className={input} value={assignRole} onChange={e=>setAssignRole(e.target.value as typeof assignRole)}>
          <option value="developer">Developer</option><option value="designer">Designer</option><option value="client">Client</option>
        </select>
        <button disabled={busy} className="rounded-xl bg-emerald-500 px-4 font-bold text-emerald-950 disabled:opacity-50">Assign</button>
      </form>
    </div>}
    {role === "admin" && <InvitationManager tenantId={tenantId} projectId={projectId}/>}
    <div className="border-t border-emerald-900/50 pt-5">
      <h3 className="mb-3 font-semibold">Project tasks</h3>
      {(role === "admin" || role === "project_manager") && <form onSubmit={e=>void submit(e, "/api/infra/agency/projects/tasks",
        { tenantId, projectId, action: "create", title: newTask, assignedTo: assignedTo || undefined, dueAt: dueDate ? new Date(dueDate+"T12:00:00").getTime() : undefined },
        async () => { setNewTask(""); setDueDate(""); setAssignedTo(""); await loadTasks(); })}
        className="responsive-form-grid mb-4 grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto]">
        <input className={input} required aria-label="Task title" minLength={2} maxLength={160} placeholder="Task title" value={newTask} onChange={e=>setNewTask(e.target.value)}/>
        <input className={input} aria-label="Task assignee UID" placeholder="Firebase UID (optional)" value={assignedTo} onChange={e=>setAssignedTo(e.target.value)}/>
        <input className={input} type="date" aria-label="Task due date" value={dueDate} onChange={e=>setDueDate(e.target.value)}/>
        <button disabled={busy} className="rounded-xl bg-emerald-500 px-4 font-bold text-emerald-950">Add</button>
      </form>}
      <div className="space-y-2">
        <button type="button" disabled={busy||taskLoading} onClick={()=>void loadTasks()} className="text-xs text-emerald-300 underline">Refresh tasks</button>
        {taskError&&<p role="alert" className="text-sm text-red-200">{taskError}</p>}
        {taskLoading&&<p role="status" className="text-sm text-slate-300">Loading tasks…</p>}
        {!taskLoading&&!taskError&&tasks.length===0 && <p className="text-sm text-slate-400">No tasks available.</p>}
        {tasks.map(task=><div key={task.id} className="flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-lg bg-[#081512] px-3 py-2">
          <span className="min-w-0 break-words text-sm">{task.title}{task.dueAt ? <span className="ml-2 text-xs text-[#a8bfaf]">Due {new Date(task.dueAt).toLocaleDateString()}</span> : null}</span>
          <select aria-label={"Task status "+task.title} className="rounded-md border border-emerald-800 bg-[#081512] p-2 text-xs" value={task.status}
            disabled={busy || !task.canUpdate}
            onChange={async e=>{
              if(pending.current)return;
              pending.current=true;setBusy(true);
              const status=e.target.value as Task["status"];
              try { const result = await action("/api/infra/agency/projects/tasks",{action:"update",tenantId,projectId,taskId:task.id,status,revision:task.revision??1});
                setTasks(all=>all.map(v=>v.id===task.id?{...v,status,revision:result.revision}:v));setMessage("Task updated."); }
              catch(err){setMessage(err instanceof Error?err.message:"Unable to change task");await loadTasks();}
              finally{pending.current=false;setBusy(false);}
            }}>
            {[task.status, ...taskTransitions[task.status]].map(s=><option key={s} value={s}>{s.replaceAll("_"," ")}</option>)}
          </select>
        </div>)}
      </div>
    </div>
    <ProjectResources project={project} role={role}/>
    {(role==="admin"||role==="designer") && <div className="border-t border-emerald-900/50 pt-5">
      <h3 className="mb-3 font-semibold">Attach Figma asset</h3>
      <form className="responsive-form-grid grid min-w-0 gap-2 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto]" onSubmit={e=>void submit(e, "/api/infra/agency/projects/figma",
        { tenantId, projectId, name: figmaName, url: figmaUrl },
        async ()=>{setFigmaName("");setFigmaUrl("");window.dispatchEvent(new Event("pincode:figma-updated"));})}>
        <input className={input} required placeholder="Design name" value={figmaName} onChange={e=>setFigmaName(e.target.value)}/>
        <input className={input} type="url" required placeholder="https://www.figma.com/..." value={figmaUrl} onChange={e=>setFigmaUrl(e.target.value)}/>
        <button disabled={busy} className="rounded-xl bg-emerald-500 px-4 font-bold text-emerald-950">Attach</button>
      </form>
    </div>}
    {(role==="admin"||role==="developer") && <div className="border-t border-emerald-900/50 pt-5">
      <h3 className="mb-3 font-semibold">Preview environment variable</h3>
      <p className="mb-3 text-xs text-slate-400">Preview only. Existing production secrets cannot be read in this interface.</p>
      <form className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]" onSubmit={e=>void submit(e, "/api/infra/agency/projects/env",
        { tenantId, projectId, key: envKey, value: envValue, target: "preview" },
        ()=>{setEnvKey("");setEnvValue("");})}>
        <input className={input} required placeholder="VARIABLE_NAME" value={envKey} onChange={e=>setEnvKey(e.target.value)}/>
        <input className={input} type="password" required autoComplete="off" placeholder="Private value" value={envValue} onChange={e=>setEnvValue(e.target.value)}/>
        <button disabled={busy} className="rounded-xl bg-emerald-500 px-4 font-bold text-emerald-950">Save</button>
      </form>
    </div>}
  </section>;
}
