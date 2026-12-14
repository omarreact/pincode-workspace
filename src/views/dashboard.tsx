import { CountUp, useCountUp } from "@/components/count-up";
import { InlineLoader } from "@/components/preloader";
import { useQuery } from "@tanstack/react-query";
import { CalendarCheck, Check, Download, CheckSquare, Target, Circle, FolderKanban, SlidersHorizontal, TriangleAlert, Users, X } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { hrefOf, NAV } from "@/components/shell";
import { AssignmentsCard, MeetingCard, NotificationsCard, ProjectRings, QuickActions, TodayTasksCard, WeekCard } from "@/views/dashboard-widgets";
import { Badge, Button, Card, DuePill, HealthPill, Page, PageSkeleton, Select } from "@/components/ui";
import { isAdmin } from "@/lib/workspace/pure";
import { bytes, csvEscape, downloadText, errText, isOverdue, labelOf, shortDate, shortStamp, TASK_STATUS_LABEL, ROLE_LABEL } from "@/lib/workspace/format";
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
  const visibleProjects = dash?.projects ?? [];
  const activeFilters = [search.project, mine ? undefined : search.member, search.status, search.from, search.to].filter(Boolean).length;
  const assigned = (dash?.mine ?? []);
  const calendarTasks = dash ? [...dash.overdue, ...dash.mine, ...dash.upcoming].filter((t, i, l) => l.findIndex((x) => x.id === t.id) === i) : [];
  const [showFilters, setShowFilters] = useState(false);
  useEffect(() => { if (activeFilters > 0) setShowFilters(true); }, [activeFilters]);

  return (
    <Page
      title={mine ? "My dashboard" : greeting(me.data?.member?.name)}
      lede={mine ? "Work assigned to you, from the live project records." : dash ? (dash.upcoming.length ? `${dash.upcoming.length} upcoming deadline${dash.upcoming.length === 1 ? "" : "s"} across ${dash.stats.activeProjects} active project${dash.stats.activeProjects === 1 ? "" : "s"}.` : "Nothing is due soon. Counts and lists come from the live workspace records.") : "Loading the latest from the workspace."}
    >
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="outline" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
          <SlidersHorizontal className="size-4" /> Filters{activeFilters ? ` (${activeFilters})` : ""}
        </Button>
        {activeFilters ? <Button variant="outline" onClick={() => onSearch({ scope: search.scope })}>Clear filters</Button> : null}
        <Link to="/projects" search={{ status: undefined, view: undefined }} className="inline-flex h-9 items-center rounded-md border border-line px-3 text-sm font-medium hover:bg-surface-2">New project</Link>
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
          {me.data?.member ? <QuickActions role={me.data.member.role} /> : null}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 [&>*]:min-w-0">
            <NotificationsCard />
            <AssignmentsCard mineOnly={mine} tasks={assigned} />
            <WeekCard tasks={calendarTasks} />
            <TodayTasksCard tasks={assigned} />
            <div className="space-y-4">
              <ProjectRings projects={dash.projects} />
              <MeetingCard />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
            <Stat tone="green" icon={FolderKanban} label="Projects" value={dash.stats.totalProjects} hint={`${dash.stats.activeProjects} active · ${dash.stats.completedProjects} completed`} trend={dash.trend.projects} />
            <Stat tone="teal" icon={CheckSquare} label="Tasks" value={dash.stats.totalTasks} hint={`${dash.stats.inProgress} in progress`} trend={dash.trend.created} />
            <Stat tone={dash.stats.overdue > 0 ? "red" : "slate"} icon={TriangleAlert} label="Overdue" value={dash.stats.overdue} hint={`${dash.stats.completedWeek} completed this week`} trend={dash.trend.completed} />
            <Stat tone="ink" icon={Users} label="People in view" value={dash.stats.members} hint={memberId ? "Filtered" : "Active members you can see"} trend={dash.trend.days.map((day) => dash.activity.filter((item) => item.createdAt.slice(0, 10) === day).length)} />
          </div>
          <div className="grid gap-4 lg:grid-cols-5 [&>*]:min-w-0">
            <div className="space-y-4 lg:col-span-2">
              <ProgressCard done={dash.tasksByStatus.find((row) => row.status === "completed")?.count ?? 0} total={dash.stats.totalTasks} overdue={dash.stats.overdue} week={dash.stats.completedWeek} />
              <FocusCard rows={[...dash.overdue, ...dash.mine, ...dash.upcoming]} />
            </div>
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
          </div>
          {!mine ? <GetStarted steps={[
            { label: "Create your first project", done: dash.stats.totalProjects > 0, to: "/projects" },
            { label: "Add a task", done: dash.stats.totalTasks > 0, to: "/tasks" },
            { label: "Invite a teammate", done: (members.data ?? []).length > 1, to: "/admin/users" },
            { label: "Connect GitHub", done: dash.github.length > 0, to: "/github" },
          ]} /> : null}
          <div className="grid gap-4 xl:grid-cols-2 [&>*]:min-w-0">
            <Card>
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
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Project health</h2>
              <div className="space-y-2">
                {visibleProjects.length ? visibleProjects.map((project) => (
                  <Link key={project.id} to="/projects/$id" params={{ id: project.id }} className="flex items-center justify-between gap-3 rounded-md px-2 py-2 hover:bg-surface-2">
                    <span>
                      <span className="block text-sm font-medium">{project.name}</span>
                      <span className="text-xs text-muted">{project.code} · {project.taskDone}/{project.taskTotal} done</span>
                    </span>
                    <HealthPill health={project.health} />
                  </Link>
                )) : <p className="text-sm text-muted">No projects yet. Create one to start tracking work.</p>}
              </div>
            </Card>
          </div>
          <div className="grid gap-4 lg:grid-cols-2 [&>*]:min-w-0">
            <TaskList title="My assigned tasks" rows={mine ? dash.upcoming.filter((task) => task.assigneeId === me.data?.member?.userId).concat(dash.mine).filter((task, index, list) => list.findIndex((item) => item.id === task.id) === index).slice(0, 8) : dash.mine} />
            <TaskList title="Upcoming deadlines" rows={dash.upcoming} />
            <TaskList title="Overdue" rows={dash.overdue} overdue />
            <PeopleOverview rows={dash.workload} members={members.data ?? []} />
            {dash.workload.length ? (
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Team workload</h2>
              {dash.workload.map((row) => (
                <div key={row.userId} className="mb-2">
                  <div className="mb-1 flex justify-between text-sm"><span>{row.name}</span><span className="text-muted">{row.open} open</span></div>
                  <div className="h-1.5 rounded-full bg-surface-2"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${Math.min(100, row.open * 12)}%` }} /></div>
                </div>
              ))}
            </Card>
            ) : null}
            {dash.recentFiles.length ? (
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Recent files</h2>
              {dash.recentFiles.map((file) => (
                <Link key={file.id} to="/files/$id" params={{ id: file.id }} className="flex items-center justify-between py-1 text-sm hover:text-accent">
                  <span>{file.name}</span><span className="text-xs text-muted">{bytes(file.sizeBytes)}</span>
                </Link>
              ))}
            </Card>
            ) : null}
            {dash.recentMessages.length ? (
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Recent discussions</h2>
              {dash.recentMessages.map((message) => (
                <Link key={message.id} to="/chat/$id" params={{ id: message.channelId }} className="block py-1 text-sm">
                  <span className="font-medium">#{message.channel}</span> <span className="text-muted">{message.author}: {message.body}</span>
                </Link>
              ))}
            </Card>
            ) : null}
            {dash.github.length ? (
            <Card>
              <h2 className="mb-3 text-sm font-semibold">GitHub activity</h2>
              {dash.github.map((event) => (
                <p key={event.id} className="py-1 text-sm"><span className="font-medium">{event.event}</span> {event.repo} · {event.summary}</p>
              ))}
            </Card>
            ) : null}
          </div>
        </>
      ) : null}
      <Launchpad admin={Boolean(me.data?.member && isAdmin(me.data.member.role))} />
    </Page>
  );
}

function Filter({ label, value, onChange, children }: { label: string; value: string; onChange: (value: string) => void; children: React.ReactNode }) {
  return (
    <label className="text-xs text-muted">{label}
      <Select className="mt-1" value={value} onChange={(event) => onChange(event.target.value)}>{children}</Select>
    </label>
  );
}

function Launchpad({ admin }: { admin: boolean }) {
  return (
    <section aria-label="Workspace launchpad" className="space-y-3">
      <h2 className="text-sm font-semibold">Everything in your workspace</h2>
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {NAV.map((group) => {
          const items = group.items.filter((item) => !item.admin || admin);
          if (!items.length) return null;
          return (
            <Card key={group.label} className="p-0">
              <p className="border-b border-line px-4 py-2.5 text-xs font-semibold tracking-wide text-accent uppercase">{group.label}</p>
              <ul className="p-1.5">
                {items.map((item) => {
                  const Icon = item.icon;
                  return (
                    <li key={item.to + item.label}>
                      <Link to={item.to as "/dashboard"} search={item.search as never} className="flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-ink/90 transition-colors hover:bg-surface-2 hover:text-ink" data-href={hrefOf(item.to, item.search)}>
                        <Icon className="size-4 shrink-0 text-muted" />
                        <span className="truncate">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </Card>
          );
        })}
      </div>
    </section>
  );
}

function PeopleOverview({ rows, members }: { rows: { userId: string; name: string; open: number }[]; members: { userId: string; name: string; role: string; jobTitle: string; status: string }[] }) {
  const open = new Map(rows.map((r) => [r.userId, r.open]));
  const active = members.filter((m) => m.status === "active");
  return (
    <Card className="p-0">
      <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Team overview</h2>
      {active.length === 0 ? <p className="p-4 text-sm text-muted">No active members yet.</p> : (
        <ul className="divide-y divide-line">
          {active.map((m) => (
            <li key={m.userId} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span className="min-w-0"><span className="block truncate font-medium">{m.name}</span><span className="block truncate text-xs text-muted">{m.jobTitle || "—"}</span></span>
              <span className="flex shrink-0 items-center gap-2"><Badge tone="neutral">{labelOf(ROLE_LABEL, m.role)}</Badge><span className="w-14 text-right text-xs text-muted">{open.get(m.userId) ?? 0} open</span></span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function greeting(name?: string): string {
  const h = new Date().getHours();
  const part = h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
  const first = name?.trim().split(/\s+/)[0];
  return first ? `${part}, ${first}` : "Overview";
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
function FocusCard({ rows }: { rows: { id: string; title: string; projectCode: string; dueDate: string | null; status: string }[] }) {
  const today = new Date().toISOString().slice(0, 10);
  const due = rows.filter((task, i, list) => task.status !== "completed" && task.dueDate && task.dueDate.slice(0, 10) <= today && list.findIndex((x) => x.id === task.id) === i);
  return (
    <section className="rounded-3xl bg-ink p-6 text-bg">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-full bg-bg/15"><Target className="size-4" aria-hidden /></span>
        <h2 className="text-base font-semibold text-bg">Due today</h2>
        <span className="ml-auto rounded-full bg-accent px-2.5 py-0.5 text-xs font-semibold text-accent-fg">{due.length}</span>
      </div>
      {due.length ? (
        <ul className="mt-4 space-y-2">
          {due.slice(0, 4).map((task) => (
            <li key={task.id}>
              <Link to="/tasks" search={{ task: task.id }} className="flex items-center justify-between gap-3 rounded-2xl bg-bg/10 px-4 py-3 text-sm hover:bg-bg/20">
                <span className="min-w-0 truncate font-medium">{task.title}</span>
                <span className="shrink-0 text-xs opacity-70">{task.projectCode}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-4 flex items-center gap-2 text-sm opacity-75"><CalendarCheck className="size-4" aria-hidden /> Nothing is due today.</p>
      )}
    </section>
  );
}

function ProgressCard({ done, total, overdue, week }: { done: number; total: number; overdue: number; week: number }) {
  const target = total > 0 ? Math.round((done / total) * 100) : 0;
  const pct = Math.round(useCountUp(target, 1100));
  const r = 44;
  const c = 2 * Math.PI * r;
  return (
    <section className="flex flex-wrap items-center gap-6 rounded-3xl p-6 text-ink" style={{ background: "linear-gradient(135deg,#dff8ef 0%,#c4f0dc 100%)" }}>
      <div className="relative size-28 shrink-0">
        <svg viewBox="0 0 100 100" className="size-full -rotate-90" aria-hidden>
          <circle cx="50" cy="50" r={r} fill="none" stroke="rgba(255,255,255,0.75)" strokeWidth="10" />
          <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-accent)" strokeWidth="10" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
        </svg>
        <p className="absolute inset-0 grid place-items-center text-2xl font-extrabold tracking-tight">{pct}%</p>
      </div>
      <div className="min-w-0 flex-1">
        <h2 className="text-lg">Delivery progress</h2>
        <p className="mt-1 text-sm text-ink/70">
          {total > 0 ? `${done} of ${total} tasks are done.` : "No tasks yet. Add one to start tracking progress."}
        </p>
        <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
          <span className="rounded-full bg-white/80 px-3 py-1 text-accent-ink">{week} done this week</span>
          {overdue > 0 ? <span className="rounded-full bg-white px-3 py-1 text-danger">{overdue} overdue</span> : <span className="rounded-full bg-white/60 px-3 py-1 text-ink/70">Nothing overdue</span>}
        </div>
      </div>
    </section>
  );
}

function TaskList({ title, rows, overdue = false }: { title: string; rows: { id: string; title: string; projectCode: string; dueDate: string | null; status: string; priority: string }[]; overdue?: boolean }) {
  if (!rows.length) return null;
  return (
    <Card>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {rows.length ? rows.map((task) => (
        <Link key={task.id} to="/tasks" search={{ task: task.id }} className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm first:border-0">
          <span>
            <span className="block font-medium">{task.title}</span>
            <span className="text-xs text-muted">{task.projectCode} · {labelOf(TASK_STATUS_LABEL, task.status)}</span>
          </span>
          <span className="flex flex-col items-end gap-1 text-xs text-muted">{shortDate(task.dueDate)}<DuePill due={task.dueDate} status={task.status} /></span>
        </Link>
      )) : <p className="text-sm text-muted">Nothing here.</p>}
    </Card>
  );
}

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
