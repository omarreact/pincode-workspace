import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { hrefOf, NAV } from "@/components/shell";
import { Badge, Button, Card, Page, Select, statusTone } from "@/components/ui";
import { isAdmin } from "@/lib/workspace/pure";
import { bytes, errText, isOverdue, labelOf, shortDate, shortStamp, TASK_STATUS_LABEL, ROLE_LABEL } from "@/lib/workspace/format";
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

  return (
    <Page
      title={mine ? "My dashboard" : "Overview"}
      lede={mine ? "Work assigned to you, from the live project records." : "Counts and lists come from the workspace database. Empty means nothing has been recorded yet."}
    >
      <Card>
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
      </Card>
      <Launchpad admin={Boolean(me.data?.member && isAdmin(me.data.member.role))} />
      {data.isPending && !dash ? (
        <div className="rounded-lg border border-line bg-surface px-4 py-8 text-sm text-muted">Loading overview…</div>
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
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <Stat label="Projects" value={dash.stats.totalProjects} hint={`${dash.stats.activeProjects} active · ${dash.stats.completedProjects} completed`} />
            <Stat label="Tasks" value={dash.stats.totalTasks} hint={`${dash.stats.inProgress} in progress`} />
            <Stat label="Overdue" value={dash.stats.overdue} hint={`${dash.stats.completedWeek} completed this week`} warn={dash.stats.overdue > 0} />
            <Stat label="People in view" value={dash.stats.members} hint={memberId ? "Filtered" : "Active members you can see"} />
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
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
                    <Badge tone={statusTone(project.health)}>{project.health}</Badge>
                  </Link>
                )) : <p className="text-sm text-muted">No projects yet. Create one to start tracking work.</p>}
              </div>
            </Card>
          </div>
          <div className="grid gap-4 lg:grid-cols-2">
            <TaskList title="My assigned tasks" rows={mine ? dash.upcoming.filter((task) => task.assigneeId === me.data?.member?.userId).concat(dash.mine).filter((task, index, list) => list.findIndex((item) => item.id === task.id) === index).slice(0, 8) : dash.mine} />
            <TaskList title="Upcoming deadlines" rows={dash.upcoming} />
            <TaskList title="Overdue" rows={dash.overdue} overdue />
            <PeopleOverview rows={dash.workload} members={members.data ?? []} />
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Team workload</h2>
              {dash.workload.length ? dash.workload.map((row) => (
                <div key={row.userId} className="mb-2">
                  <div className="mb-1 flex justify-between text-sm"><span>{row.name}</span><span className="text-muted">{row.open} open</span></div>
                  <div className="h-1.5 rounded-full bg-surface-2"><div className="h-1.5 rounded-full bg-accent" style={{ width: `${Math.min(100, row.open * 12)}%` }} /></div>
                </div>
              )) : <p className="text-sm text-muted">No open assignments.</p>}
            </Card>
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Recent files</h2>
              {dash.recentFiles.length ? dash.recentFiles.map((file) => (
                <Link key={file.id} to="/files/$id" params={{ id: file.id }} className="flex items-center justify-between py-1 text-sm hover:text-accent">
                  <span>{file.name}</span><span className="text-xs text-muted">{bytes(file.sizeBytes)}</span>
                </Link>
              )) : <p className="text-sm text-muted">No files uploaded.</p>}
            </Card>
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Recent discussions</h2>
              {dash.recentMessages.length ? dash.recentMessages.map((message) => (
                <Link key={message.id} to="/chat/$id" params={{ id: message.channelId }} className="block py-1 text-sm">
                  <span className="font-medium">#{message.channel}</span> <span className="text-muted">{message.author}: {message.body}</span>
                </Link>
              )) : <p className="text-sm text-muted">Channels are quiet.</p>}
            </Card>
            <Card>
              <h2 className="mb-3 text-sm font-semibold">GitHub activity</h2>
              {dash.github.length ? dash.github.map((event) => (
                <p key={event.id} className="py-1 text-sm"><span className="font-medium">{event.event}</span> {event.repo} · {event.summary}</p>
              )) : <p className="text-sm text-muted">No GitHub events stored. Connect a token under Integrations when you want repository activity.</p>}
            </Card>
            <Card>
              <h2 className="mb-3 text-sm font-semibold">Activity</h2>
              {dash.activity.length ? dash.activity.map((item) => (
                <p key={item.id} className="py-1 text-sm"><span className="font-medium">{item.actor}</span> {item.detail} <span className="text-xs text-muted">{shortStamp(item.createdAt)}</span></p>
              )) : <p className="text-sm text-muted">No activity recorded.</p>}
            </Card>
          </div>
        </>
      ) : null}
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
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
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

function Stat({ label, value, hint, warn = false }: { label: string; value: number; hint: string; warn?: boolean }) {
  return (
    <Card>
      <p className="text-xs text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-semibold ${warn ? "text-danger" : ""}`}>{value}</p>
      <p className="text-xs text-muted">{hint}</p>
    </Card>
  );
}

function TaskList({ title, rows, overdue = false }: { title: string; rows: { id: string; title: string; projectCode: string; dueDate: string | null; status: string; priority: string }[]; overdue?: boolean }) {
  return (
    <Card>
      <h2 className="mb-3 text-sm font-semibold">{title}</h2>
      {rows.length ? rows.map((task) => (
        <Link key={task.id} to="/tasks" search={{ task: task.id }} className="flex items-center justify-between gap-2 border-t border-line py-2 text-sm first:border-0">
          <span>
            <span className="block font-medium">{task.title}</span>
            <span className="text-xs text-muted">{task.projectCode} · {labelOf(TASK_STATUS_LABEL, task.status)}</span>
          </span>
          <span className={overdue || isOverdue(task.dueDate, task.status) ? "text-xs text-danger" : "text-xs text-muted"}>{shortDate(task.dueDate)}</span>
        </Link>
      )) : <p className="text-sm text-muted">Nothing here.</p>}
    </Card>
  );
}
