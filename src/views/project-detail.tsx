import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/user-avatar";
import { Badge, Button, Card, Empty, Field, HealthPill, Input, Page, Select, statusTone, Textarea } from "@/components/ui";
import { useUi } from "@/lib/workspace/ui-store";
import { canManageProjects, canWrite } from "@/lib/workspace/pure";
import { scopeOf } from "@/lib/workspace/permissions";
import { errText, labelOf, PRIORITIES, PRIORITY_LABEL, PROJECT_STATUSES, PROJECT_STATUS_LABEL, shortDate, shortStamp, TASK_STATUS_LABEL } from "@/lib/workspace/format";
import { boot, deleteProject, deleteProjectLink, listMembers, loadDocs, loadProject, loadTasks, saveProjectLink, setProjectMembers, updateProject } from "@/server/fns";
import { Copy, Download, ExternalLink, FileText, Github, Globe, Link2, Map as MapIcon, Package, Plus, Trash2 } from "lucide-react";
import { TaskDrawer } from "./work";
import { ProjectInfraCard } from "@/components/infra/ProjectInfraCard";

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
          <ResourceLinks
            projectId={id}
            links={detail.data?.links ?? []}
            canEdit={canManageProjects(role)}
            onChanged={() => client.invalidateQueries({ queryKey: ["project", id] })}
          />
          <ProjectInfraCard projectId={id} />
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
            <div key={item.createdAt + index} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0"><UserAvatar userId={item.actorId} name={item.actor} size={32} /><p className="min-w-0 flex-1 text-sm"><span className="font-medium">{item.actor || "Someone"}</span> {item.detail}</p><span className="shrink-0 text-xs text-muted">{shortStamp(item.createdAt)}</span></div>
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
            <UserAvatar userId={person.userId} name={person.name} size={24} />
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

type ProjectLink = { id: string; kind: string; label: string; url: string };

const LINK_KIND_OPTIONS: { value: string; label: string; icon: typeof Globe }[] = [
  { value: "live", label: "Live site", icon: Globe },
  { value: "github", label: "GitHub repository", icon: Github },
  { value: "html", label: "HTML site download", icon: Download },
  { value: "theme", label: "WordPress theme download", icon: Package },
  { value: "content", label: "Content file", icon: FileText },
  { value: "sitemap", label: "Sitemap page", icon: MapIcon },
  { value: "other", label: "Other link", icon: Link2 },
];

function hostOf(url: string): string {
  try {
    const parsed = new URL(url);
    return parsed.host + (parsed.pathname === "/" ? "" : parsed.pathname);
  } catch {
    return url;
  }
}

function ResourceLinks({ projectId, links, canEdit, onChanged }: { projectId: string; links: ProjectLink[]; canEdit: boolean; onChanged: () => void }) {
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState("live");
  const [label, setLabel] = useState("");
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    try {
      const chosen = LINK_KIND_OPTIONS.find((option) => option.value === kind);
      await saveProjectLink({ data: { projectId, kind, label: label || chosen?.label || kind, url } });
      toast.success("Link added.");
      setLabel("");
      setUrl("");
      setAdding(false);
      onChanged();
    } catch (error) {
      toast.error(errText(error));
    } finally {
      setBusy(false);
    }
  }

  async function remove(link: ProjectLink) {
    if (!window.confirm(`Remove "${link.label}" from this project?`)) return;
    try {
      await deleteProjectLink({ data: { projectId, id: link.id } });
      onChanged();
    } catch (error) {
      toast.error(errText(error));
    }
  }

  async function copy(link: ProjectLink) {
    try {
      await navigator.clipboard.writeText(link.url);
      toast.success("Link copied.");
    } catch {
      toast.error("Could not copy. Open the link and copy it from the address bar.");
    }
  }

  return (
    <Card className="md:col-span-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <p className="text-sm font-semibold">Project resources</p>
          <p className="text-xs text-muted">Live site, source, downloads, content and sitemap in one place.</p>
        </div>
        {canEdit ? <Button variant="outline" onClick={() => setAdding((value) => !value)}><Plus className="h-4 w-4" /> Add link</Button> : null}
      </div>
      {adding ? (
        <form onSubmit={add} className="mt-3 grid gap-2 md:grid-cols-[180px_1fr_1.4fr_auto]">
          <Select value={kind} onChange={(event) => setKind(event.target.value)} aria-label="Link type">
            {LINK_KIND_OPTIONS.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
          </Select>
          <Input value={label} onChange={(event) => setLabel(event.target.value)} placeholder="Name (optional)" aria-label="Link name" />
          <Input value={url} onChange={(event) => setUrl(event.target.value)} placeholder="https://" required aria-label="Link address" />
          <Button type="submit" disabled={busy}>{busy ? "Saving" : "Save"}</Button>
        </form>
      ) : null}
      {links.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No links yet.{canEdit ? " Use Add link to attach the live site, repo or downloads." : ""}</p>
      ) : (
        <ul className="mt-3 grid gap-2 md:grid-cols-2">
          {links.map((link) => {
            const Icon = LINK_KIND_OPTIONS.find((option) => option.value === link.kind)?.icon ?? Link2;
            const isDownload = link.kind === "html" || link.kind === "theme" || link.kind === "content";
            return (
              <li key={link.id} className="flex items-center gap-3 rounded-md border border-line bg-surface px-3 py-2">
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md bg-accent-soft text-accent-ink"><Icon className="h-4 w-4" /></span>
                <a href={link.url} target="_blank" rel="noopener noreferrer" {...(isDownload ? { download: "" } : {})} className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{link.label}</span>
                  <span className="block truncate text-xs text-muted">{hostOf(link.url)}</span>
                </a>
                <a href={link.url} target="_blank" rel="noopener noreferrer" className="rounded p-1.5 text-muted hover:text-ink" aria-label={`Open ${link.label}`}><ExternalLink className="h-4 w-4" /></a>
                <button type="button" onClick={() => copy(link)} className="rounded p-1.5 text-muted hover:text-ink" aria-label={`Copy ${link.label} link`}><Copy className="h-4 w-4" /></button>
                {canEdit ? <button type="button" onClick={() => remove(link)} className="rounded p-1.5 text-muted hover:text-danger" aria-label={`Remove ${link.label}`}><Trash2 className="h-4 w-4" /></button> : null}
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
