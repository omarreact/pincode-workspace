import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import { UserAvatar } from "@/components/user-avatar";
import { Badge, Button, Card, DuePill, Empty, Field, Input, Modal, Page, priorityTone, Select, statusTone, Textarea } from "@/components/ui";
import { useUi } from "@/lib/workspace/ui-store";
import { canWrite } from "@/lib/workspace/pure";
import { scopeOf } from "@/lib/workspace/permissions";
import { errText, isOverdue, labelOf, minutesLabel, PRIORITIES, PRIORITY_LABEL, shortDate, shortStamp, TASK_STATUSES, TASK_STATUS_LABEL } from "@/lib/workspace/format";
import {
  addComment,
  boot,
  deleteTask,
  bulkUpdateTasks,
  createTask,
  deleteMilestone,
  deleteTime,
  loadMilestones,
  loadProjects,
  loadTask,
  loadTasks,
  loadTime,
  logTime,
  removeDependency,
  saveMilestone,
  setDependency,
  startTimer,
  stopTimer,
  updateTask,
} from "@/server/fns";

export type TaskSearch = { kind?: string; project?: string; status?: string; priority?: string; mine?: string; q?: string; task?: string };

export function TasksPage({ search, onSearch }: { search: TaskSearch; onSearch: (next: TaskSearch) => void }) {
  const ui = useUi();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const tasks = useQuery({
    queryKey: ["tasks", search],
    queryFn: () => loadTasks({
      data: {
        projectId: search.project || undefined,
        status: search.status || undefined,
        priority: search.priority || undefined,
        kind: search.kind || undefined,
        q: search.q || undefined,
        mine: search.mine === "1",
      },
    }),
  });
  const [selected, setSelected] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState("todo");
  const role = session.data?.member?.role ?? "viewer";
  const rows = (tasks.data ?? []).filter((task) => !task.parentId);

  return (
    <Page
      title={search.kind === "bug" ? "Bug tracker" : search.mine === "1" ? "My tasks" : "All tasks"}
      lede="Status changes are saved immediately and written to the task history."
      actions={canWrite(role) ? <Button onClick={() => ui.open("task", search.project)}>New task</Button> : null}
    >
      <Card>
        <div className="grid gap-2 md:grid-cols-5">
          <Input placeholder="Search title" value={search.q ?? ""} onChange={(event) => onSearch({ ...search, q: event.target.value || undefined })} />
          <Select value={search.project ?? ""} onChange={(event) => onSearch({ ...search, project: event.target.value || undefined })}>
            <option value="">All projects</option>
            {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </Select>
          <Select value={search.status ?? ""} onChange={(event) => onSearch({ ...search, status: event.target.value || undefined })}>
            <option value="">Any status</option>
            {TASK_STATUSES.map((status) => <option key={status} value={status}>{labelOf(TASK_STATUS_LABEL, status)}</option>)}
          </Select>
          <Select value={search.priority ?? ""} onChange={(event) => onSearch({ ...search, priority: event.target.value || undefined })}>
            <option value="">Any priority</option>
            {PRIORITIES.map((priority) => <option key={priority} value={priority}>{labelOf(PRIORITY_LABEL, priority)}</option>)}
          </Select>
          <Select value={search.kind ?? ""} onChange={(event) => onSearch({ ...search, kind: event.target.value || undefined })}>
            <option value="">Tasks and bugs</option>
            <option value="task">Tasks</option>
            <option value="bug">Bugs</option>
          </Select>
        </div>
      </Card>
      {canWrite(role) && selected.length ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm">{selected.length} selected</span>
          <Select className="max-w-40" value={bulkStatus} onChange={(event) => setBulkStatus(event.target.value)}>
            {TASK_STATUSES.map((status) => <option key={status} value={status}>{labelOf(TASK_STATUS_LABEL, status)}</option>)}
          </Select>
          <Button onClick={async () => {
            try {
              await bulkUpdateTasks({ data: { ids: selected, status: bulkStatus } });
              toast.success("Tasks updated.");
              setSelected([]);
              await tasks.refetch();
            } catch (error) {
              toast.error(errText(error));
            }
          }}>Apply status</Button>
        </div>
      ) : null}
      {rows.length === 0 ? <Empty title="No tasks" body="Create a task or change the filters." /> : (
        <div className="overflow-x-auto rounded-3xl border border-line bg-surface">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="text-xs text-muted"><tr><th className="p-3" /><th className="p-3">Task</th><th className="p-3">Status</th><th className="p-3">Priority</th><th className="p-3">Assignee</th><th className="p-3">Due</th></tr></thead>
            <tbody>
              {rows.map((task) => (
                <tr key={task.id} className="border-t border-line">
                  <td className="p-3"><input type="checkbox" checked={selected.includes(task.id)} onChange={(event) => setSelected((list) => event.target.checked ? [...list, task.id] : list.filter((id) => id !== task.id))} aria-label={`Select ${task.title}`} /></td>
                  <td className="p-3">
                    <button className="text-left font-medium" onClick={() => onSearch({ ...search, task: task.id })}>{task.title}</button>
                    <p className="text-xs text-muted">{task.projectCode}{task.kind === "bug" ? " · bug" : ""}{task.subtaskTotal ? ` · ${task.subtaskDone}/${task.subtaskTotal} subtasks` : ""}</p>
                  </td>
                  <td className="p-3"><Badge tone={statusTone(task.status)}>{labelOf(TASK_STATUS_LABEL, task.status)}</Badge></td>
                  <td className="p-3"><Badge tone={priorityTone(task.priority)}>{labelOf(PRIORITY_LABEL, task.priority)}</Badge></td>
                  <td className="p-3">{task.assigneeName ? <span className="flex items-center gap-2"><UserAvatar userId={task.assigneeId} name={task.assigneeName} size={24} />{task.assigneeName}</span> : "—"}</td>
                  <td className="p-3"><span className="mr-2">{shortDate(task.dueDate)}</span><DuePill due={task.dueDate} status={task.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {search.task ? <TaskDrawer id={search.task} onClose={() => onSearch({ ...search, task: undefined })} /> : null}
    </Page>
  );
}

export function BoardPage({ projectId, onProject }: { projectId?: string; onProject?: (project?: string) => void }) {
  const client = useQueryClient();
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const tasks = useQuery({ queryKey: ["tasks", "board", projectId ?? ""], queryFn: () => loadTasks({ data: { projectId } }) });
  const [open, setOpen] = useState<string | null>(null);
  const rows = (tasks.data ?? []).filter((task) => !task.parentId);

  async function move(id: string, status: string) {
    try {
      await updateTask({ data: { id, status } });
      await client.invalidateQueries({ queryKey: ["tasks"] });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  return (
    <Page title="Kanban" lede="Drag a card to another column. Refresh the page and it stays there.">
      <Select className="max-w-xs" value={projectId ?? ""} onChange={(event) => onProject?.(event.target.value || undefined)}>
        <option value="">All visible projects</option>
        {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
      </Select>
      <div className="flex gap-3 overflow-x-auto pb-2">
        {TASK_STATUSES.map((status) => (
          <div
            key={status}
            className="w-64 shrink-0 rounded-lg bg-surface-2 p-2"
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => {
              const id = event.dataTransfer.getData("text/plain");
              if (id) void move(id, status);
            }}
          >
            <p className="px-1 py-2 text-xs font-medium text-muted">{labelOf(TASK_STATUS_LABEL, status)}</p>
            <div className="space-y-2">
              {rows.filter((task) => task.status === status).map((task) => (
                <button
                  key={task.id}
                  draggable
                  onDragStart={(event) => event.dataTransfer.setData("text/plain", task.id)}
                  onClick={() => setOpen(task.id)}
                  className="block w-full rounded-md border border-line bg-surface p-3 text-left"
                >
                  <p className="text-sm font-medium">{task.title}</p>
                  <p className="mt-1 flex items-center gap-1.5 text-xs text-muted">{task.assigneeName ? <UserAvatar userId={task.assigneeId} name={task.assigneeName} size={18} /> : null}{task.projectCode} · {task.assigneeName || "Unassigned"}</p>
                  {isOverdue(task.dueDate, task.status) ? <p className="mt-1 text-xs text-danger">Overdue {shortDate(task.dueDate)}</p> : null}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
      {open ? <TaskDrawer id={open} onClose={() => setOpen(null)} /> : null}
    </Page>
  );
}

export function CalendarPage() {
  const tasks = useQuery({ queryKey: ["tasks", "calendar"], queryFn: () => loadTasks({ data: {} }) });
  const [cursor, setCursor] = useState(() => new Date());
  const [open, setOpen] = useState<string | null>(null);
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const first = new Date(year, month, 1).getDay();
  const days = new Date(year, month + 1, 0).getDate();
  const cells = [...Array.from({ length: first }, () => 0), ...Array.from({ length: days }, (_, index) => index + 1)];
  const byDay = useMemo(() => {
    const map = new Map<string, { id: string; title: string; status: string }[]>();
    for (const task of tasks.data ?? []) {
      if (!task.dueDate || task.parentId) continue;
      const key = task.dueDate.slice(0, 10);
      map.set(key, [...(map.get(key) ?? []), task]);
    }
    return map;
  }, [tasks.data]);

  return (
    <Page title="Calendar" lede="Tasks with a due date." actions={
      <>
        <Button variant="outline" onClick={() => setCursor(new Date(year, month - 1, 1))}>Previous</Button>
        <Button variant="outline" onClick={() => setCursor(new Date(year, month + 1, 1))}>Next</Button>
      </>
    }>
      <p className="text-sm font-medium">{cursor.toLocaleString(undefined, { month: "long", year: "numeric" })}</p>
      <div className="grid grid-cols-7 gap-1 text-xs text-muted">{["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <div key={day} className="px-1">{day}</div>)}</div>
      <div className="grid grid-cols-7 gap-1 [&>*]:min-w-0">
        {cells.map((day, index) => {
          const key = day ? `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}` : "";
          const items = key ? byDay.get(key) ?? [] : [];
          return (
            <div key={index} className="min-h-20 rounded-md border border-line bg-surface p-1">
              <p className="text-xs text-muted">{day || ""}</p>
              {items.slice(0, 3).map((task) => (
                <button key={task.id} className="mt-1 block w-full truncate rounded bg-accent-soft px-1 text-left text-xs text-accent" onClick={() => setOpen(task.id)}>{task.title}</button>
              ))}
            </div>
          );
        })}
      </div>
      {open ? <TaskDrawer id={open} onClose={() => setOpen(null)} /> : null}
    </Page>
  );
}

export function RoadmapPage() {
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const rows = (projects.data ?? []).filter((project) => project.status !== "archived");
  return (
    <Page title="Roadmap" lede="Target windows from project start and due dates.">
      {rows.length === 0 ? <Empty title="No projects" body="Roadmap bars appear after projects have dates." /> : (
        <div className="space-y-3">
          {rows.map((project) => (
            <Link key={project.id} to="/projects/$id" params={{ id: project.id }} className="block rounded-lg border border-line bg-surface p-3">
              <div className="flex items-center justify-between gap-3">
                <span className="font-medium">{project.name}</span>
                <Badge tone={statusTone(project.status)}>{labelOf(TASK_STATUS_LABEL, project.status) === project.status ? project.status.replaceAll("_", " ") : project.status.replaceAll("_", " ")}</Badge>
              </div>
              <p className="mt-1 text-xs text-muted">{shortDate(project.startDate)} → {shortDate(project.targetDate)} · {project.taskDone}/{project.taskTotal} tasks</p>
              <div className="mt-2 h-2 rounded-full bg-surface-2"><div className="h-2 rounded-full bg-accent" style={{ width: `${project.taskTotal ? Math.round((project.taskDone / project.taskTotal) * 100) : 8}%` }} /></div>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

export function MilestonesPage() {
  const client = useQueryClient();
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const milestones = useQuery({ queryKey: ["milestones"], queryFn: () => loadMilestones({ data: {} }) });
  const [projectId, setProjectId] = useState("");
  const [title, setTitle] = useState("");
  const [dueDate, setDueDate] = useState("");

  return (
    <Page title="Milestones" lede="Checkpoints inside projects you can access.">
      <Card>
        <form className="grid gap-3 md:grid-cols-4" onSubmit={async (event) => {
          event.preventDefault();
          try {
            await saveMilestone({ data: { projectId, title, dueDate: dueDate || undefined } });
            setTitle("");
            toast.success("Milestone saved.");
            await client.invalidateQueries({ queryKey: ["milestones"] });
          } catch (error) {
            toast.error(errText(error));
          }
        }}>
          <Select value={projectId} onChange={(event) => setProjectId(event.target.value)} required>
            <option value="">Project</option>
            {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </Select>
          <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Milestone" required />
          <Input type="date" value={dueDate} onChange={(event) => setDueDate(event.target.value)} />
          <Button type="submit">Add</Button>
        </form>
      </Card>
      {(milestones.data ?? []).length === 0 ? <Empty title="No milestones" body="Add the first checkpoint for a project." /> : (
        <div className="space-y-2">
          {(milestones.data ?? []).map((item) => (
            <Card key={item.id} className="flex items-center justify-between gap-3">
              <div>
                <p className="font-medium">{item.title}</p>
                <p className="text-xs text-muted">{item.projectName} · {item.status} · {shortDate(item.dueDate)}</p>
              </div>
              <Button variant="ghost" onClick={async () => {
                await deleteMilestone({ data: { id: item.id } });
                await client.invalidateQueries({ queryKey: ["milestones"] });
              }}>Remove</Button>
            </Card>
          ))}
        </div>
      )}
    </Page>
  );
}

export function TimePage() {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const entries = useQuery({ queryKey: ["time"], queryFn: () => loadTime({ data: {} }) });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const tasks = useQuery({ queryKey: ["tasks", "time"], queryFn: () => loadTasks({ data: { mine: true } }) });
  const [note, setNote] = useState("");
  const [projectId, setProjectId] = useState("");
  const [taskId, setTaskId] = useState("");
  const [minutes, setMinutes] = useState(30);
  const running = session.data?.running;

  return (
    <Page title="Time tracking" lede="A timer and manual logs. Nothing is recorded unless you start it.">
      <div className="grid gap-3 md:grid-cols-2">
        <Card>
          <h2 className="font-semibold">{running ? "Timer running" : "Start timer"}</h2>
          {running ? (
            <Button className="mt-3" onClick={async () => { await stopTimer(); await client.invalidateQueries(); }}>Stop</Button>
          ) : (
            <form className="mt-3 space-y-2" onSubmit={async (event) => {
              event.preventDefault();
              try {
                await startTimer({ data: { note, projectId: projectId || undefined, taskId: taskId || undefined } });
                toast.success("Timer started.");
                await client.invalidateQueries();
              } catch (error) {
                toast.error(errText(error));
              }
            }}>
              <Select value={projectId} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">No project</option>
                {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </Select>
              <Select value={taskId} onChange={(event) => setTaskId(event.target.value)}>
                <option value="">No task</option>
                {(tasks.data ?? []).map((task) => <option key={task.id} value={task.id}>{task.title}</option>)}
              </Select>
              <Input value={note} onChange={(event) => setNote(event.target.value)} placeholder="What are you working on?" />
              <Button type="submit">Start</Button>
            </form>
          )}
        </Card>
        <Card>
          <h2 className="font-semibold">Manual log</h2>
          <form className="mt-3 space-y-2" onSubmit={async (event) => {
            event.preventDefault();
            try {
              await logTime({ data: { minutes, note, projectId: projectId || undefined, taskId: taskId || undefined } });
              toast.success("Time logged.");
              await client.invalidateQueries({ queryKey: ["time"] });
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Field label="Minutes"><Input type="number" min={1} value={minutes} onChange={(event) => setMinutes(Number(event.target.value))} /></Field>
            <Button type="submit">Save log</Button>
          </form>
        </Card>
      </div>
      <div className="space-y-2">
        {(entries.data ?? []).map((entry) => (
          <Card key={entry.id} className="flex items-center justify-between gap-3">
            <div>
              <p className="text-sm font-medium">{entry.taskTitle || entry.projectName || entry.note || "Work log"}</p>
              <p className="text-xs text-muted">{shortStamp(entry.startedAt)} · {entry.running ? "running" : minutesLabel(entry.minutes)}</p>
            </div>
            <Button variant="ghost" onClick={async () => { await deleteTime({ data: { id: entry.id } }); await client.invalidateQueries({ queryKey: ["time"] }); }}>Delete</Button>
          </Card>
        ))}
      </div>
    </Page>
  );
}

export function TaskDrawer({ id, onClose }: { id: string; onClose: () => void }) {
  const client = useQueryClient();
  const task = useQuery({ queryKey: ["task", id], queryFn: () => loadTask({ data: { id } }) });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const role = session.data?.member?.role ?? "viewer";
  const [comment, setComment] = useState("");
  const [subtask, setSubtask] = useState("");
  const [dependsOn, setDependsOn] = useState("");
  const detail = task.data;
  const siblings = useQuery({
    queryKey: ["tasks", detail?.task.projectId ?? ""],
    queryFn: () => loadTasks({ data: { projectId: detail?.task.projectId } }),
    enabled: Boolean(detail?.task.projectId),
  });

  async function patch(input: Parameters<typeof updateTask>[0]["data"]) {
    try {
      await updateTask({ data: input });
      await client.invalidateQueries();
    } catch (error) {
      toast.error(errText(error));
    }
  }

  return (
    <Modal open title={detail?.task.title ?? "Task"} onClose={onClose} wide>
      {!detail ? <div className="h-24 animate-pulse rounded-md bg-surface-2" /> : (
        <div className="space-y-4">
          <div className="grid gap-3 md:grid-cols-2">
            <Field label="Title"><Input defaultValue={detail.task.title} onBlur={(event) => void patch({ id, title: event.target.value })} /></Field>
            <Field label="Status">
              <Select value={detail.task.status} onChange={(event) => void patch({ id, status: event.target.value })}>
                {TASK_STATUSES.map((status) => <option key={status} value={status}>{labelOf(TASK_STATUS_LABEL, status)}</option>)}
              </Select>
            </Field>
            <Field label="Priority">
              <Select value={detail.task.priority} onChange={(event) => void patch({ id, priority: event.target.value })}>
                {PRIORITIES.map((priority) => <option key={priority} value={priority}>{labelOf(PRIORITY_LABEL, priority)}</option>)}
              </Select>
            </Field>
            <Field label="Due"><Input type="date" defaultValue={detail.task.dueDate ?? ""} onBlur={(event) => void patch({ id, dueDate: event.target.value || null })} /></Field>
            <Field label="Estimate minutes"><Input type="number" defaultValue={detail.task.estimateMinutes} onBlur={(event) => void patch({ id, estimateMinutes: Number(event.target.value) })} /></Field>
            <Field label="Tags"><Input defaultValue={detail.task.tags} onBlur={(event) => void patch({ id, tags: event.target.value })} /></Field>
            <Field label="Repeat">
              <Select value={detail.task.recur} onChange={(event) => void patch({ id, recur: event.target.value })}>
                <option value="">None</option>
                <option value="daily">Daily</option>
                <option value="weekly">Weekly</option>
                <option value="monthly">Monthly</option>
              </Select>
            </Field>
            <Field label="GitHub ref"><Input defaultValue={detail.task.githubRef} placeholder="issue or PR URL" onBlur={(event) => void patch({ id, githubRef: event.target.value })} /></Field>
          </div>
          <Field label="Description"><Textarea defaultValue={detail.task.description} onBlur={(event) => void patch({ id, description: event.target.value })} /></Field>
          <div>
            <h3 className="text-sm font-semibold">Subtasks</h3>
            {detail.subtasks.map((item) => (
              <label key={item.id} className="mt-1 flex items-center gap-2 text-sm">
                <input type="checkbox" checked={item.status === "completed"} onChange={(event) => void patch({ id: item.id, status: event.target.checked ? "completed" : "todo" })} />
                {item.title}
              </label>
            ))}
            <form className="mt-2 flex gap-2" onSubmit={async (event) => {
              event.preventDefault();
              await createTask({ data: { projectId: detail.task.projectId, parentId: id, title: subtask, status: "todo" } });
              setSubtask("");
              await client.invalidateQueries();
            }}>
              <Input value={subtask} onChange={(event) => setSubtask(event.target.value)} placeholder="Add subtask" />
              <Button type="submit" variant="outline">Add</Button>
            </form>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Dependencies</h3>
            {detail.dependencies.map((item) => (
              <div key={item.id} className="mt-1 flex items-center justify-between text-sm">
                <span>{item.title} · {item.status}</span>
                <button className="text-xs text-danger" onClick={async () => { await removeDependency({ data: { taskId: id, dependsOnId: item.id } }); await client.invalidateQueries(); }}>Remove</button>
              </div>
            ))}
            <form className="mt-2 flex gap-2" onSubmit={async (event) => {
              event.preventDefault();
              try {
                await setDependency({ data: { taskId: id, dependsOnId: dependsOn } });
                await client.invalidateQueries();
              } catch (error) {
                toast.error(errText(error));
              }
            }}>
              <Select value={dependsOn} onChange={(event) => setDependsOn(event.target.value)}>
                <option value="">Depends on…</option>
                {(siblings.data ?? []).filter((item) => item.id !== id).map((item) => <option key={item.id} value={item.id}>{item.title}</option>)}
              </Select>
              <Button type="submit" variant="outline">Link</Button>
            </form>
          </div>
          <div>
            <h3 className="text-sm font-semibold">Comments</h3>
            {detail.comments.map((item) => <p key={item.id} className="mt-2 flex items-start gap-2 text-sm"><UserAvatar userId={item.userId} name={item.author} size={26} className="mt-0.5" /><span><span className="font-medium">{item.author}</span> {item.body}</span></p>)}
            <form className="mt-2 flex gap-2" onSubmit={async (event) => {
              event.preventDefault();
              await addComment({ data: { taskId: id, body: comment } });
              setComment("");
              await client.invalidateQueries({ queryKey: ["task", id] });
            }}>
              <Input value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Comment. Use @Name to mention." />
              <Button type="submit" variant="outline">Send</Button>
            </form>
          </div>
          <div>
            <h3 className="text-sm font-semibold">History</h3>
            {detail.activity.map((item) => <p key={item.id} className="text-xs text-muted">{shortStamp(item.createdAt)} · {item.actor} {item.action} {item.detail}</p>)}
          </div>
          <p className="text-xs text-muted">Project {projects.data?.find((project) => project.id === detail.task.projectId)?.name}. <Link to="/projects/$id" params={{ id: detail.task.projectId }} className="text-accent">Open project</Link></p>
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" onClick={() => void startTimer({ data: { taskId: id, projectId: detail.task.projectId } }).then(() => client.invalidateQueries({ queryKey: ["boot"] }))}>Track time on this task</Button>
            {scopeOf(role, "task", "delete") !== "none" ? (
              <Button
                variant="ghost"
                className="text-danger"
                onClick={async () => {
                  if (!window.confirm("Delete this task and its subtasks? You can restore it from Deleted items for 30 days.")) return;
                  try {
                    await deleteTask({ data: { id } });
                    toast.success("Task deleted.");
                    onClose();
                    await client.invalidateQueries();
                  } catch (error) {
                    toast.error(errText(error));
                  }
                }}
              >
                Delete task
              </Button>
            ) : null}
          </div>
        </div>
      )}
    </Modal>
  );
}
