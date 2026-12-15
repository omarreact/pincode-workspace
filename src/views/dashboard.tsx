import { CountUp } from "@/components/count-up";
import { InlineLoader } from "@/components/preloader";
import { useQuery } from "@tanstack/react-query";
import { Check, Download, CheckSquare, Circle, FolderKanban, SlidersHorizontal, TriangleAlert, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

import { BrandMark } from "@/components/brand";
import { AssignmentsCard, ProjectRings, WeekCard } from "@/views/dashboard-widgets";
import { Button, Card, Page, Select } from "@/components/ui";

import { csvEscape, downloadText, errText, labelOf, shortStamp, TASK_STATUS_LABEL } from "@/lib/workspace/format";
import { classifyLoadError } from "@/lib/deploy-policy";
import { listMembers, loadDashboard, loadProjects } from "@/server/fns";

export type DashboardSearch = {
  scope?: string;
  project?: string;
  member?: string;
  status?: string;
  from?: string;
  to?: string;
};

export function Dashboard({ search, onSearch }: { search: DashboardSearch; onSearch: (next: DashboardSearch) => void }) {
  const mine = search.scope === "mine";
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers() });
  const data = useQuery({
    queryKey: ["dashboard", search],
    queryFn: () =>
      loadDashboard({
        data: {
          projectId: search.project || undefined,
          memberId: mine ? undefined : search.member || undefined,
          status: search.status || undefined,
          from: search.from || undefined,
          to: search.to || undefined,
        },
      }),
  });
  const me = useQuery({ queryKey: ["boot"], queryFn: async () => (await import("@/server/fns")).boot() });
  const memberId = mine ? me.data?.member?.userId : search.member;
  const dash = data.data;
  const activeFilters = [search.project, mine ? undefined : search.member, search.status, search.from, search.to].filter(Boolean).length;
  const calendarTasks = dash ? [...dash.overdue, ...dash.mine, ...dash.upcoming].filter((t, i, l) => l.findIndex((x) => x.id === t.id) === i) : [];
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => { if (activeFilters > 0) setShowFilters(true); }, [activeFilters]);

  return (
    <div className="space-y-5">
      <section className="pin-hero">
        <p className="inline-flex items-center gap-2 text-sm font-semibold text-accent-ink">
          <BrandMark className="size-5" /> PINCODE IT Team Workspace
        </p>
        <h1 className="mt-3 text-3xl font-bold text-ink md:text-4xl">{mine ? "My dashboard" : greeting(me.data?.member?.name)}</h1>
        <p className="mt-2 max-w-2xl text-sm text-muted md:text-base">
          {new Intl.DateTimeFormat("en", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date())}
          {dash ? ` · ${summary(dash.stats.overdue, dash.upcoming.length, dash.stats.activeProjects)}` : ""}
        </p>
      </section>
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal className="size-4" /> Filters{activeFilters ? ` (${activeFilters})` : ""}
        </Button>
        {activeFilters ? <Button variant="outline" onClick={() => onSearch({ scope: search.scope })}>Clear filters</Button> : null}
        {dash ? (
          <Button
            variant="outline"
            className="ml-auto"
            onClick={() => {
              const head = ["Type", "Name", "Project", "Status", "Priority", "Due", "Assignee"];
              const rows: (string | number)[][] = [
                ...dash.projects.map((p) => ["Project", p.name, p.code, `${p.taskDone}/${p.taskTotal} tasks done`, "", "", ""]),
                ...[...dash.mine, ...dash.upcoming, ...dash.overdue]
                  .filter((t, i, l) => l.findIndex((x) => x.id === t.id) === i)
                  .map((t) => ["Task", t.title, t.projectCode, t.status, t.priority, t.dueDate ?? "", t.assigneeName ?? ""]),
              ];
              downloadText("pincode-overview.csv", "text/csv", [head, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n"));
            }}
          >
            <Download className="size-4" /> Export data .csv
          </Button>
        ) : null}
      </div>
      {showFilters ? <Card>
        <div className="grid gap-3 md:grid-cols-3 xl:grid-cols-6">
          <Filter label="Project" value={search.project ?? ""} onChange={(project) => onSearch({ ...search, project: project || undefined })}>
            <option value="">All projects</option>
            {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </Filter>
          {!mine ? (
            <Filter label="Member" value={search.member ?? ""} onChange={(member) => onSearch({ ...search, member: member || undefined })}>
              <option value="">Everyone</option>
              {(members.data ?? []).map((member) => <option key={member.userId} value={member.userId}>{member.name}</option>)}
            </Filter>
          ) : null}
          <Filter label="Task status" value={search.status ?? ""} onChange={(status) => onSearch({ ...search, status: status || undefined })}>
            <option value="">Any status</option>
            {Object.entries(TASK_STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </Filter>
          <label className="text-xs text-muted">Due from
            <input className="mt-1 h-11 w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink" type="date" value={search.from ?? ""} onChange={(event) => onSearch({ ...search, from: event.target.value || undefined })} />
          </label>
          <label className="text-xs text-muted">Due to
            <input className="mt-1 h-11 w-full rounded-lg border border-line bg-surface px-2 text-sm text-ink" type="date" value={search.to ?? ""} onChange={(event) => onSearch({ ...search, to: event.target.value || undefined })} />
          </label>
        </div>
      </Card> : null}
      {data.isPending && !dash ? (
        <InlineLoader />
      ) : data.isError ? (
        <Card>
          <h2 className="text-sm font-semibold">
            {classifyLoadError(errText(data.error)) === "unauthorized"
              ? "Sign-in required"
              : classifyLoadError(errText(data.error)) === "database"
                ? "Database unavailable"
                : "Overview could not load"}
          </h2>
          <p className="mt-2 text-sm text-muted">{errText(data.error)}</p>
          <Button className="mt-3" onClick={() => void data.refetch()}>Retry</Button>
        </Card>
      ) : dash ? (
        <>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat tone="green" icon={FolderKanban} label="Projects" value={dash.stats.totalProjects} hint={`${dash.stats.activeProjects} active · ${dash.stats.completedProjects} completed`} trend={dash.trend.projects} />
            <Stat tone="teal" icon={CheckSquare} label="Tasks" value={dash.stats.totalTasks} hint={`${dash.stats.inProgress} in progress`} trend={dash.trend.created} />
            <Stat tone={dash.stats.overdue > 0 ? "red" : "slate"} icon={TriangleAlert} label="Overdue" value={dash.stats.overdue} hint={`${dash.stats.completedWeek} completed this week`} trend={dash.trend.completed} />
            <Stat tone="ink" icon={Users} label="People in view" value={dash.stats.members} hint={memberId ? "Filtered" : "Active members you can see"} trend={dash.trend.days.map((day) => dash.activity.filter((item) => item.createdAt.slice(0, 10) === day).length)} />
          </div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
            <AssignmentsCard mineOnly={mine} tasks={dash.mine} />
            <WeekCard tasks={calendarTasks} />
            <ProjectRings projects={dash.projects} />
          </div>
          <div className="grid gap-4 lg:grid-cols-5 [&>*]:min-w-0">
            <Card className="lg:col-span-3">
              <h2 className="mb-2 text-lg">Recent activity</h2>
              {dash.activity.length ? dash.activity.slice(0, 6).map((item) => (
                <div key={item.id} className="flex items-center gap-3 border-t border-line py-3 first:border-t-0">
                  <span className="grid size-9 shrink-0 place-items-center rounded-full bg-accent-soft text-sm font-extrabold text-accent-ink">{(item.actor || "?").charAt(0).toUpperCase()}</span>
                  <p className="min-w-0 flex-1 text-sm"><span className="font-semibold">{item.actor}</span> <span className="text-muted">{item.detail}</span></p>
                  <span className="shrink-0 text-xs text-muted">{shortStamp(item.createdAt)}</span>
                </div>
              )) : <p className="text-sm text-muted">No activity recorded yet.</p>}
            </Card>
            <Card className="lg:col-span-2">
              <h2 className="mb-3 text-sm font-semibold">Tasks by status</h2>
              {dash.tasksByStatus.length ? (
                <div className="h-56">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dash.tasksByStatus.map((row) => ({ name: labelOf(TASK_STATUS_LABEL, row.status), count: row.count }))}>
                      <XAxis dataKey="name" tick={{ fill: "var(--color-muted)", fontSize: 11 }} interval={0} angle={-25} height={60} textAnchor="end" />
                      <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted)", fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="count" fill="var(--color-accent)" radius={4} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : <p className="text-sm text-muted">No tasks match these filters.</p>}
            </Card>
          </div>
          {!mine ? <GetStarted steps={[
            { label: "Create your first project", done: dash.stats.totalProjects > 0, to: "/projects" },
            { label: "Add a task", done: dash.stats.totalTasks > 0, to: "/tasks" },
            { label: "Invite a teammate", done: (members.data ?? []).length > 1, to: "/admin/users" },
            { label: "Connect GitHub", done: dash.github.length > 0, to: "/github" },
          ]} /> : null}
        </>
      ) : null}
    </div>
  );
}

function Filter({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <label className="text-xs text-muted">{label}
      <Select className="mt-1" value={value} onChange={(event) => onChange(event.target.value)}>{children}</Select>
    </label>
  );
}

function properName(name?: string): string {
  const first = name?.trim().split(/\s+/)[0] ?? "";
  if (!first) return "";
  // Account names are sometimes typed in capitals; show them the way people write a name.
  return first === first.toUpperCase() ? first.charAt(0) + first.slice(1).toLowerCase() : first;
}

function greeting(name?: string): string {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const first = properName(name);
  return first ? `${part}, ${first}` : "Overview";
}

function summary(overdue: number, upcoming: number, active: number): string {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
  if (overdue > 0) return `${plural(overdue, "task")} overdue and ${plural(upcoming, "deadline")} coming up`;
  if (upcoming > 0) return `${plural(upcoming, "deadline")} coming up across ${plural(active, "active project")}`;
  return "You are all caught up";
}

const CHIP: Record<string, string> = {
  green: "bg-accent-soft text-accent-ink",
  teal: "bg-info/15 text-info",
  red: "bg-danger-soft text-danger",
  slate: "bg-surface-2 text-muted",
  ink: "bg-ink text-bg",
};

// Tiny trend line for the last seven days. Flat and quiet when there is nothing to show.
function Sparkline({ values, tone }: { values: number[]; tone: string }) {
  const max = Math.max(1, ...values);
  const w = 96;
  const h = 28;
  const pts = values.map((v, i) => [(i / Math.max(1, values.length - 1)) * w, h - 3 - (v / max) * (h - 8)] as const);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const color = tone === "red" ? "var(--color-danger)" : tone === "ink" ? "var(--color-ink)" : "var(--color-accent)";
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-24" aria-hidden>
      <path d={`${line} L${w} ${h} L0 ${h} Z`} fill={color} opacity="0.1" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {pts.length ? <circle cx={pts[pts.length - 1][0]} cy={pts[pts.length - 1][1]} r="2.6" fill={color} /> : null}
    </svg>
  );
}

function Stat({ tone, icon: Icon, label, value, hint, trend }: { tone: keyof typeof CHIP; icon: typeof Users; label: string; value: number; hint: string; trend?: number[] }) {
  return (
    <section className="glass p-5">
      <div className="flex items-center justify-between gap-2">
        <p className="text-sm font-medium text-muted">{label}</p>
        <span className={`grid size-9 place-items-center rounded-full ${CHIP[tone] ?? CHIP.slate}`}><Icon className="size-4" /></span>
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="text-4xl font-bold tracking-tight text-ink"><CountUp value={value} /></p>
        {trend ? <Sparkline values={trend} tone={tone} /> : null}
      </div>
      <p className="mt-2 inline-flex rounded-full bg-surface-2 px-2.5 py-1 text-xs font-medium text-muted">{hint}</p>
    </section>
  );
}

// The one dark card: what needs attention today.
function GetStarted({ steps }: { steps: { label: string; done: boolean; to: string }[] }) {
  const [hidden, setHidden] = useState(true);
  useEffect(() => {
    try { setHidden(localStorage.getItem("dash-getstarted") === "off"); } catch { setHidden(false); }
  }, []);
  if (hidden || steps.every((step) => step.done)) return null;
  const done = steps.filter((step) => step.done).length;
  return (
    <Card>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold">Get started · {done} of {steps.length} done</h2>
          <p className="text-xs text-muted">Finish these and this card goes away.</p>
        </div>
        <button
          type="button"
          aria-label="Hide the get-started card"
          className="cursor-pointer rounded-md p-1 text-muted hover:bg-surface-2"
          onClick={() => { setHidden(true); try { localStorage.setItem("dash-getstarted", "off"); } catch { /* storage unavailable */ } }}
        ><X className="size-4" /></button>
      </div>
      <ul className="mt-3 space-y-1">
        {steps.map((step) => (
          <li key={step.label}>
            <Link to={step.to} className="flex items-center gap-2 rounded-md px-2 py-2 text-sm hover:bg-surface-2">
              {step.done ? <Check className="size-4 text-ok" /> : <Circle className="size-4 text-muted" />}
              <span className={step.done ? "text-muted line-through" : "font-medium"}>{step.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </Card>
  );
}
