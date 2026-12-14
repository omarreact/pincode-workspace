import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bell, CalendarDays, CheckCheck, CheckSquare, ChevronLeft, ChevronRight, FileUp, FolderPlus, MessageSquare, Plus, Video } from "lucide-react";
import { useMemo, useState } from "react";
import { canManageProjects, canWrite } from "@/lib/workspace/pure";
import { labelOf, PRIORITY_LABEL, shortStamp, TASK_STATUS_LABEL } from "@/lib/workspace/format";
import { useUi } from "@/lib/workspace/ui-store";
import { loadMilestones, loadNotifications, readAllNotifications, recentMeetings } from "@/server/fns";

// Widgets for the Overview page. Every one reads the workspace's own data and uses actions the app already has.

export type DashTask = {
  id: string;
  title: string;
  projectCode: string;
  projectName: string;
  dueDate: string | null;
  status: string;
  priority: string;
  assigneeName: string | null;
  subtaskTotal: number;
  subtaskDone: number;
};

export type DashProject = { id: string; name: string; code: string; taskDone: number; taskTotal: number };

const PRIORITY_TONE: Record<string, string> = {
  critical: "bg-danger-soft text-danger",
  high: "bg-danger-soft text-danger",
  medium: "bg-info/15 text-info",
  low: "bg-surface-2 text-muted",
};

const STAGE: Record<string, number> = { backlog: 0, todo: 0, in_progress: 50, in_review: 75, testing: 90, blocked: 25, completed: 100 };

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

function compactDate(value: string) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "" : new Intl.DateTimeFormat("en", { month: "short", day: "numeric" }).format(d);
}

function initials(name: string | null | undefined) {
  return (name || "?").trim().charAt(0).toUpperCase();
}

function Panel({ title, action, children, className = "" }: { title: string; action?: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <section className={`glass flex min-w-0 flex-col rounded-3xl p-5 ${className}`}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold text-ink">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// Round tiles for the things people reach for most. Each one opens a screen or dialog the app already has.
export function QuickActions({ role }: { role: string }) {
  const ui = useUi();
  const tile = "glass group flex min-h-16 items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-medium text-ink transition hover:-translate-y-0.5 hover:border-accent/50";
  const icon = "grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink transition group-hover:bg-accent group-hover:text-accent-fg";
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-5" aria-label="Quick actions">
      {canWrite(role) ? (
        <button type="button" className={tile} onClick={() => ui.open("task")}>
          <span className={icon}><Plus className="size-4" aria-hidden /></span>New task
        </button>
      ) : null}
      {canManageProjects(role) ? (
        <button type="button" className={tile} onClick={() => ui.open("project")}>
          <span className={icon}><FolderPlus className="size-4" aria-hidden /></span>New project
        </button>
      ) : null}
      <Link to="/meet" className={tile}><span className={icon}><Video className="size-4" aria-hidden /></span>Start a meeting</Link>
      <Link to="/chat" search={{ scope: undefined }} className={tile}><span className={icon}><MessageSquare className="size-4" aria-hidden /></span>Team chat</Link>
      <Link to="/files" className={tile}><span className={icon}><FileUp className="size-4" aria-hidden /></span>Share a file</Link>
    </div>
  );
}

export function NotificationsCard() {
  const client = useQueryClient();
  const notes = useQuery({ queryKey: ["notes"], queryFn: () => loadNotifications() });
  const rows = (notes.data ?? []).slice(0, 4);
  const unread = (notes.data ?? []).filter((n) => !n.readAt).length;
  return (
    <Panel
      title="Notifications"
      action={
        <button
          type="button"
          disabled={unread === 0}
          className="inline-flex cursor-pointer items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium text-accent-ink hover:bg-accent-soft disabled:cursor-default disabled:opacity-40 disabled:hover:bg-transparent"
          onClick={async () => { await readAllNotifications(); await client.invalidateQueries(); }}
        >
          <CheckCheck className="size-3.5" aria-hidden /> Clear
        </button>
      }
    >
      {notes.isPending ? <p className="py-6 text-center text-sm text-muted">Loading…</p> : null}
      {!notes.isPending && rows.length === 0 ? (
        <div className="grid flex-1 place-items-center py-6 text-center text-sm text-muted">
          <div><span className="mx-auto mb-2 grid size-10 place-items-center rounded-full bg-accent-soft text-accent-ink"><Bell className="size-5" aria-hidden /></span>You are all caught up.</div>
        </div>
      ) : (
        <ul className="space-y-1.5">
          {rows.map((note) => (
            <li key={note.id}>
              <a href={note.href || "/notifications"} className="flex items-start gap-3 rounded-2xl px-2 py-2 hover:bg-surface-2">
                <span className={`mt-1.5 size-2 shrink-0 rounded-full ${note.readAt ? "bg-line" : "bg-accent"}`} aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium text-ink">{note.title}</span>
                  <span className="block truncate text-xs text-muted">{note.body}</span>
                </span>
                <span className="shrink-0 whitespace-nowrap text-[11px] text-muted">{compactDate(note.createdAt)}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
      <Link to="/notifications" className="mt-auto pt-3 text-xs font-medium text-accent-ink hover:underline">See all notifications</Link>
    </Panel>
  );
}

type AssignFilter = "all" | "today" | "overdue" | "high";

export function AssignmentsCard({ tasks, mineOnly }: { tasks: DashTask[]; mineOnly: boolean }) {
  const [filter, setFilter] = useState<AssignFilter>("all");
  const today = iso(new Date());
  const shown = tasks.filter((task) => {
    if (filter === "today") return task.dueDate?.slice(0, 10) === today;
    if (filter === "overdue") return Boolean(task.dueDate && task.dueDate.slice(0, 10) < today);
    if (filter === "high") return task.priority === "high" || task.priority === "critical";
    return true;
  });
  const pill = (key: AssignFilter, label: string) => (
    <button
      key={key}
      type="button"
      aria-pressed={filter === key}
      onClick={() => setFilter(key)}
      className={`cursor-pointer rounded-full px-3 py-1 text-xs font-medium transition-colors ${filter === key ? "bg-ink text-bg" : "bg-surface-2 text-muted hover:text-ink"}`}
    >
      {label}
    </button>
  );
  return (
    <Panel title={mineOnly ? "My assignments" : "Assignments"} action={<Link to="/tasks" className="text-xs font-medium text-accent-ink hover:underline">All tasks</Link>}>
      <div className="mb-3 flex flex-wrap gap-1.5">{pill("all", "All")}{pill("today", "Today")}{pill("overdue", "Overdue")}{pill("high", "High priority")}</div>
      {shown.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">{filter === "all" ? "Nothing is assigned to you right now." : "Nothing matches this filter."}</p>
      ) : (
        <ul className="space-y-1.5">
          {shown.slice(0, 4).map((task) => (
            <li key={task.id}>
              <Link to="/tasks" search={{ task: task.id }} className="block rounded-2xl bg-surface-2/70 px-3 py-2.5 hover:bg-surface-2">
                <span className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-ink">{task.title}</span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${PRIORITY_TONE[task.priority] ?? PRIORITY_TONE.low}`}>{PRIORITY_LABEL[task.priority] ?? task.priority}</span>
                </span>
                <span className="mt-1.5 flex items-center gap-2 text-xs text-muted">
                  <span className="rounded-full border border-line px-2 py-0.5 text-ink/80">{task.projectCode}</span>
                  {task.dueDate ? <span className={task.dueDate.slice(0, 10) < today ? "text-danger" : ""}>{task.dueDate.slice(5, 10).replace("-", "/")}</span> : <span>No due date</span>}
                  {task.assigneeName ? <span className="ml-auto grid size-5 place-items-center rounded-full bg-accent-soft text-[10px] font-bold text-accent-ink" title={task.assigneeName}>{initials(task.assigneeName)}</span> : null}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

// A week strip with the days that have something due marked, and the selected day's list underneath.
export function WeekCard({ tasks }: { tasks: DashTask[] }) {
  const milestones = useQuery({ queryKey: ["milestones"], queryFn: () => loadMilestones({ data: {} }) });
  const [offset, setOffset] = useState(0);
  const todayKey = iso(new Date());
  const [picked, setPicked] = useState(todayKey);
  const days = useMemo(() => {
    const base = new Date();
    const monday = new Date(base.getFullYear(), base.getMonth(), base.getDate() - ((base.getDay() + 6) % 7) + offset * 7);
    return Array.from({ length: 7 }, (_, i) => new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i));
  }, [offset]);
  const events = useMemo(() => {
    const map = new Map<string, { id: string; title: string; kind: "task" | "milestone"; sub: string }[]>();
    const add = (key: string, item: { id: string; title: string; kind: "task" | "milestone"; sub: string }) => map.set(key, [...(map.get(key) ?? []), item]);
    for (const task of tasks) if (task.dueDate && task.status !== "completed") add(task.dueDate.slice(0, 10), { id: task.id, title: task.title, kind: "task", sub: task.projectCode });
    for (const item of milestones.data ?? []) if (item.dueDate) add(String(item.dueDate).slice(0, 10), { id: item.id, title: item.title, kind: "milestone", sub: item.projectName });
    return map;
  }, [tasks, milestones.data]);
  const list = events.get(picked) ?? [];
  const label = new Intl.DateTimeFormat("en", { month: "long", year: "numeric" }).format(days[3]);
  return (
    <Panel
      title={label}
      action={
        <span className="inline-flex items-center gap-1">
          <button type="button" aria-label="Previous week" onClick={() => setOffset((v) => v - 1)} className="cursor-pointer rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-ink"><ChevronLeft className="size-4" /></button>
          <button type="button" aria-label="Next week" onClick={() => setOffset((v) => v + 1)} className="cursor-pointer rounded-full p-1.5 text-muted hover:bg-surface-2 hover:text-ink"><ChevronRight className="size-4" /></button>
        </span>
      }
    >
      <div className="grid grid-cols-7 gap-1" role="group" aria-label="Week">
        {days.map((day) => {
          const key = iso(day);
          const on = key === picked;
          const has = (events.get(key) ?? []).length > 0;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => setPicked(key)}
              className={`flex cursor-pointer flex-col items-center gap-0.5 rounded-2xl py-2 text-xs transition-colors ${on ? "bg-ink text-bg" : "hover:bg-surface-2"} ${key === todayKey && !on ? "ring-1 ring-accent" : ""}`}
            >
              <span className={on ? "opacity-70" : "text-muted"}>{new Intl.DateTimeFormat("en", { weekday: "short" }).format(day).slice(0, 2)}</span>
              <span className="text-sm font-semibold">{day.getDate()}</span>
              <span className={`size-1.5 rounded-full ${has ? (on ? "bg-bg" : "bg-accent") : "bg-transparent"}`} aria-hidden />
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex-1 space-y-1.5">
        {list.length === 0 ? (
          <p className="flex items-center gap-2 rounded-2xl bg-surface-2/70 px-3 py-3 text-sm text-muted"><CalendarDays className="size-4" aria-hidden /> Nothing scheduled for this day.</p>
        ) : list.slice(0, 3).map((item) => (
          <Link key={`${item.kind}${item.id}`} to={item.kind === "task" ? "/tasks" : "/calendar"} search={item.kind === "task" ? { task: item.id } : undefined as never} className="flex items-center gap-3 rounded-2xl bg-accent-soft/70 px-3 py-2.5 text-sm hover:bg-accent-soft">
            <span className="min-w-0 flex-1 truncate font-medium text-accent-ink">{item.title}</span>
            <span className="shrink-0 text-xs text-accent-ink/70">{item.kind === "milestone" ? "Milestone" : item.sub}</span>
          </Link>
        ))}
      </div>
      <Link to="/calendar" className="mt-auto pt-3 text-xs font-medium text-accent-ink hover:underline">Open calendar</Link>
    </Panel>
  );
}

// Tasks in play today, each with a progress bar: finished sub-tasks when there are any, otherwise how far along its status is.
export function TodayTasksCard({ tasks }: { tasks: DashTask[] }) {
  const today = iso(new Date());
  const rows = tasks.filter((task) => task.status !== "completed" && (task.status === "in_progress" || task.status === "in_review" || task.status === "testing" || (task.dueDate && task.dueDate.slice(0, 10) <= today))).slice(0, 4);
  return (
    <Panel title="Today tasks" action={<Link to="/tasks" className="text-xs font-medium text-accent-ink hover:underline">Open board</Link>} className="md:col-span-2">
      {rows.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">Nothing is in progress or due today.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {rows.map((task) => {
            const pct = task.subtaskTotal > 0 ? Math.round((task.subtaskDone / task.subtaskTotal) * 100) : (STAGE[task.status] ?? 0);
            return (
              <li key={task.id}>
                <Link to="/tasks" search={{ task: task.id }} className="block rounded-2xl bg-surface-2/70 p-4 hover:bg-surface-2">
                  <span className="flex items-start gap-2">
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold text-ink">{task.title}</span>
                    <span className="shrink-0 rounded-full border border-line px-2 py-0.5 text-[11px] text-muted">{task.projectCode}</span>
                  </span>
                  <span className="mt-3 flex items-center gap-3">
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label={`${task.title} progress`}>
                      <span className="block h-full rounded-full bg-accent transition-all" style={{ width: `${pct}%` }} />
                    </span>
                    <span className="text-xs font-semibold tabular-nums text-ink">{pct}%</span>
                  </span>
                  <span className="mt-3 flex items-center gap-3 text-xs text-muted">
                    {task.subtaskTotal > 0 ? <span className="inline-flex items-center gap-1"><CheckSquare className="size-3.5" aria-hidden />{task.subtaskDone}/{task.subtaskTotal}</span> : <span>{labelOf(TASK_STATUS_LABEL, task.status)}</span>}
                    {task.assigneeName ? <span className="ml-auto grid size-6 place-items-center rounded-full bg-accent-soft text-[11px] font-bold text-accent-ink" title={task.assigneeName}>{initials(task.assigneeName)}</span> : null}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

function Ring({ pct, size = 72 }: { pct: number; size?: number }) {
  const r = 30;
  const c = 2 * Math.PI * r;
  return (
    <span className="relative inline-grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle cx="36" cy="36" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="7" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute text-sm font-bold tabular-nums text-ink">{pct}%</span>
    </span>
  );
}

export function ProjectRings({ projects }: { projects: DashProject[] }) {
  const rows = projects.filter((p) => p.taskTotal > 0).slice(0, 2);
  return (
    <Panel title="Project progress">
      {rows.length === 0 ? (
        <p className="py-4 text-center text-sm text-muted">Progress shows here once a project has tasks.</p>
      ) : (
        <ul className="space-y-3">
          {rows.map((project) => (
            <li key={project.id}>
              <Link to="/projects/$id" params={{ id: project.id }} className="flex items-center gap-4 rounded-2xl p-1 hover:bg-surface-2">
                <Ring pct={Math.round((project.taskDone / project.taskTotal) * 100)} />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-ink">{project.name}</span>
                  <span className="text-xs text-muted">{project.taskDone} of {project.taskTotal} tasks done</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

export function MeetingCard() {
  const meetings = useQuery({ queryKey: ["meetings"], queryFn: () => recentMeetings(), refetchInterval: 15000 });
  const next = (meetings.data ?? []).find((m) => !m.ended);
  return (
    <Panel title="Meetings">
      {next ? (
        <div className="rounded-2xl bg-ink p-4 text-bg">
          <p className="truncate text-sm font-semibold">{next.title || "Team meeting"}</p>
          <p className="mt-1 text-xs opacity-75">{next.live > 0 ? `${next.live} in the room now` : `Started ${shortStamp(next.createdAt)}`}</p>
          <Link to="/meet/$code" params={{ code: next.id }} search={{ audio: undefined }} className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-accent px-4 text-sm font-semibold text-accent-fg hover:opacity-90"><Video className="size-4" aria-hidden /> Join</Link>
        </div>
      ) : (
        <div className="rounded-2xl bg-surface-2/70 p-4">
          <p className="text-sm text-muted">No meeting is open. Start one and invite your team.</p>
          <Link to="/meet" className="mt-3 inline-flex h-9 items-center gap-2 rounded-full bg-ink px-4 text-sm font-semibold text-bg hover:opacity-90"><Video className="size-4" aria-hidden /> Start a meeting</Link>
        </div>
      )}
    </Panel>
  );
}
