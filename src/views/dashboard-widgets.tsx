import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { useMemo, useState } from "react";

import { PRIORITY_LABEL } from "@/lib/workspace/format";

import { loadMilestones } from "@/server/fns";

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


const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;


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
  const rows = projects.filter((p) => p.taskTotal > 0).slice(0, 3);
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
