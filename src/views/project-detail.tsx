import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Field, HealthPill, Input, Page, Select, statusTone, Textarea } from "@/components/ui";
import { useUi } from "@/lib/workspace/ui-store";
import { canManageProjects, canWrite } from "@/lib/workspace/pure";
import { scopeOf } from "@/lib/workspace/permissions";
import { errText, labelOf, PRIORITIES, PRIORITY_LABEL, PROJECT_STATUSES, PROJECT_STATUS_LABEL, shortDate, shortStamp, TASK_STATUS_LABEL } from "@/lib/workspace/format";
import { boot, deleteProject, listMembers, loadDocs, loadProject, loadTasks, setProjectMembers, updateProject } from "@/server/fns";
import { TaskDrawer } from "./work";

const TABS = ["overview", "tasks", "board", "files", "discussions", "documentation", "timeline", "members", "activity"] as const;

export function ProjectDetail({ id, tab, taskId, onTab }: { id: string; tab: string; taskId?: string; onTab: (tab: string) => void }) {
  const client = useQueryClient();
  const ui = useUi();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const detail = useQuery({ queryKey: ["project", id], queryFn: () => loadProject({ data: { id } }) });
  const tasks = useQuery({ queryKey: ["tasks", id], queryFn: () => loadTasks({ data: { projectId: id } }), enabled: tab === "tasks" || tab === "board" });
  const docs = useQuery({ queryKey: ["docs", id], queryFn: () => loadDocs({ data: { projectId: id } }), enabled: tab === "documentation" });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers(), enabled: tab === "members" });
  const role = session.data?.member?.role ?? "viewer";
  const project = detail.data?.project;
  const [editing, setEditing] = useState(false);
  const navigate = useNavigate();

  if (detail.isPending) return <div className="h-40 animate-pulse rounded-lg bg-surface-2" />;
  if (detail.isError || !project) return <Empty title="Project unavailable" body={detail.error ? errText(detail.error) : "Not found."} />;

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!project) return;
    const form = new FormData(event.currentTarget);
    try {
      await updateProject({
        data: {
          id,
          name: String(form.get("name") ?? ""),
          description: String(form.get("description") ?? ""),
          status: String(form.get("status") ?? project.status),
          priority: String(form.get("priority") ?? project.priority),
          category: String(form.get("category") ?? ""),
          technologies: String(form.get("technologies") ?? ""),
          githubRepo: String(form.get("githubRepo") ?? ""),
          startDate: String(form.get("startDate") ?? "") || null,
          targetDate: String(form.get("targetDate") ?? "") || null,
        },
      });
      toast.success("Project updated.");
      setEditing(false);
      await client.invalidateQueries({ queryKey: ["project", id] });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  async function remove() {
    if (!project) return;
    const typed = window.prompt(`This deletes the project, its tasks, milestones and discussions. You can restore it from Deleted items for 30 days.\n\nType "${project.name}" to confirm.`);
    if (typed == null) return;
    try {
      await deleteProject({ data: { id, confirmName: typed } });
      toast.success("Project deleted.");
      await client.invalidateQueries();
      await navigate({ to: "/projects", search: {} as never });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  return (
    <Page
      title={project.name}
      lede={`${project.code} · ${project.category || "Uncategorized"} · ${project.technologies || "No stack listed"}`}
      actions={
        <>
          {canWrite(role) ? <Button onClick={() => ui.open("task", id)}>Add task</Button> : null}
          {canManageProjects(role) ? <Button variant="outline" onClick={() => setEditing((value) => !value)}>{editing ? "Close editor" : "Edit"}</Button> : null}
          {scopeOf(role, "project", "delete") === "all" ? <Button variant="outline" className="text-danger" onClick={() => void remove()}>Delete</Button> : null}
        </>
      }
    >
      {project.isSample ? <p className="rounded-md bg-warn-soft px-3 py-2 text-sm text-warn">Sample project for navigation only. Not an operational record.</p> : null}
      <div className="flex gap-2 overflow-x-auto">
        {TABS.map((item) => (
          <button key={item} className={`h-11 shrink-0 rounded-full px-4 text-sm capitalize ${tab === item ? "pin-btn-primary font-semibold" : "bg-surface text-ink"}`} onClick={() => onTab(item)}>
            {item}
          </button>
        ))}
      </div>
      {editing ? (
        <Card>
          <form className="grid gap-3 md:grid-cols-2" onSubmit={save}>
            <Field label="Name"><Input name="name" defaultValue={project.name} required /></Field>
            <Field label="Category"><Input name="category" defaultValue={project.category} /></Field>
            <Field label="Status">
              <Select name="status" defaultValue={project.status}>{PROJECT_STATUSES.map((item) => <option key={item} value={item}>{labelOf(PROJECT_STATUS_LABEL, item)}</option>)}</Select>
            </Field>
            <Field label="Priority">
              <Select name="priority" defaultValue={project.priority}>{PRIORITIES.map((item) => <option key={item} value={item}>{labelOf(PRIORITY_LABEL, item)}</option>)}</Select>
            </Field>
            <Field label="Start"><Input type="date" name="startDate" defaultValue={project.startDate ?? ""} /></Field>
            <Field label="Target"><Input type="date" name="targetDate" defaultValue={project.targetDate ?? ""} /></Field>
            <Field label="Technologies"><Input name="technologies" defaultValue={project.technologies} /></Field>
            <Field label="GitHub owner/name"><Input name="githubRepo" defaultValue={project.githubRepo} /></Field>
            <div className="md:col-span-2"><Field label="Description"><Textarea name="description" defaultValue={project.description} /></Field></div>
            <Button type="submit">Save project</Button>
          </form>
        </Card>
      ) : null}
      {tab === "overview" ? (
        <div className="grid gap-3 md:grid-cols-3">
          <Card><p className="text-xs text-muted">Status</p><Badge tone={statusTone(project.status)}>{labelOf(PROJECT_STATUS_LABEL, project.status)}</Badge><div className="mt-3"><HealthPill health={project.health} /></div></Card>
          <Card><p className="text-xs text-muted">Progress</p><p className="text-2xl font-semibold">{project.taskTotal ? Math.round((project.taskDone / project.taskTotal) * 100) : 0}%</p><p className="text-xs text-muted">{project.taskDone} of {project.taskTotal} tasks · {project.overdue} overdue</p></Card>
          <Card><p className="text-xs text-muted">Dates</p><p className="text-sm">{shortDate(project.startDate)} → {shortDate(project.targetDate)}</p><p className="mt-2 text-xs text-muted">Owner {project.ownerName}</p></Card>
          <Card className="md:col-span-3"><p className="text-sm">{project.description || "No description yet."}</p>{project.githubRepo ? <p className="mt-2 font-mono text-sm text-accent">{project.githubRepo}</p> : null}</Card>
        </div>
      ) : null}
      {tab === "tasks" || tab === "board" ? (
        <div className="space-y-2">
          {(tasks.data ?? []).filter((task) => !task.parentId).map((task) => (
            <Link key={task.id} to="/projects/$id" params={{ id }} search={{ tab, task: task.id }} className="flex items-center justify-between rounded-md border border-line bg-surface px-3 py-2 text-sm">
              <span>{task.title}</span>
              <span className="text-xs text-muted">{labelOf(TASK_STATUS_LABEL, task.status)} · {task.assigneeName || "Unassigned"}</span>
            </Link>
          ))}
          {(tasks.data ?? []).length === 0 ? <Empty title="No tasks" body="Add a task when work is ready to be tracked." /> : null}
        </div>
      ) : null}
      {tab === "files" ? <Card><Link className="text-sm text-accent" to="/files" search={{ project: id }}>Open project files</Link></Card> : null}
      {tab === "discussions" ? <Card>{detail.data?.channelId ? <Link className="text-sm text-accent" to="/chat/$id" params={{ id: detail.data.channelId }}>Open project channel</Link> : <p className="text-sm text-muted">No channel yet.</p>}</Card> : null}
      {tab === "documentation" ? (
        <div className="space-y-2">
          {(docs.data ?? []).map((doc) => <Link key={doc.id} to="/knowledge/$id" params={{ id: doc.id }} className="block rounded-md border border-line bg-surface px-3 py-2 text-sm">{doc.title}</Link>)}
          <Link to="/knowledge" search={{ project: id }} className="text-sm text-accent">Write documentation</Link>
        </div>
      ) : null}
      {tab === "timeline" ? (
        <div className="space-y-2">
          {(detail.data?.milestones ?? []).map((item) => (
            <Card key={item.id}><p className="font-medium">{item.title}</p><p className="text-xs text-muted">{item.status} · {shortDate(item.dueDate)}</p></Card>
          ))}
          {(detail.data?.milestones ?? []).length === 0 ? <Empty title="No milestones" body="Add milestones from the Milestones page." /> : null}
        </div>
      ) : null}
      {tab === "members" ? (
        <MembersEditor
          projectId={id}
          current={(detail.data?.members ?? []).map((member) => member.userId)}
          people={members.data ?? []}
          canEdit={canManageProjects(role)}
          onSaved={() => client.invalidateQueries({ queryKey: ["project", id] })}
        />
      ) : null}
      {tab === "activity" ? (
        <Card>
          {(detail.data?.activity ?? []).map((item, index) => (
            <p key={index} className="border-t border-line py-2 text-sm first:border-0"><span className="font-medium">{item.actor || "Someone"}</span> {item.detail} <span className="text-xs text-muted">{shortStamp(item.createdAt)}</span></p>
          ))}
        </Card>
      ) : null}
      {taskId ? <TaskDrawer id={taskId} onClose={() => onTab(tab)} /> : null}
    </Page>
  );
}

function MembersEditor({ projectId, current, people, canEdit, onSaved }: { projectId: string; current: string[]; people: { userId: string; name: string; status: string }[]; canEdit: boolean; onSaved: () => void }) {
  const [ids, setIds] = useState(current);
  return (
    <Card>
      <div className="space-y-2">
        {people.filter((person) => person.status === "active").map((person) => (
          <label key={person.userId} className="flex items-center gap-2 text-sm">
            <input type="checkbox" disabled={!canEdit} checked={ids.includes(person.userId)} onChange={(event) => setIds((list) => event.target.checked ? [...list, person.userId] : list.filter((id) => id !== person.userId))} />
            {person.name}
          </label>
        ))}
      </div>
      {canEdit ? <Button className="mt-3" onClick={async () => {
        try {
          await setProjectMembers({ data: { projectId, userIds: ids } });
          toast.success("Members updated.");
          onSaved();
        } catch (error) {
          toast.error(errText(error));
        }
      }}>Save members</Button> : null}
    </Card>
  );
}
