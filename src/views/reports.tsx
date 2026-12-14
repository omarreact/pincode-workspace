import { useQuery } from "@tanstack/react-query";
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Button, Card, Page, PageSkeleton } from "@/components/ui";
import { bytes, csvEscape, downloadPdf, downloadText, labelOf, minutesLabel, shortDate, TASK_STATUS_LABEL } from "@/lib/workspace/format";
import { loadReport } from "@/server/fns";

export function ReportsPage() {
  const report = useQuery({ queryKey: ["report"], queryFn: () => loadReport() });
  const data = report.data;
  if (!data) return <PageSkeleton stats={0} />;
  const lines = [
    `Prepared for ${data.viewer}`,
    `Storage ${bytes(data.storageBytes)}`,
    ...data.tasksByStatus.map((row) => `${labelOf(TASK_STATUS_LABEL, row.status)}: ${row.count}`),
    ...data.overdue.map((row) => `Overdue ${row.title} (${row.project}) ${shortDate(row.due)}`),
    ...data.timeByProject.map((row) => `${row.name}: ${minutesLabel(row.minutes)}`),
  ];

  function csv() {
    const header = ["section", "name", "value"];
    const rows = [
      ...data!.tasksByStatus.map((row) => ["status", row.status, row.count]),
      ...data!.openByPriority.map((row) => ["priority", row.priority, row.count]),
      ...data!.timeByProject.map((row) => ["time_project", row.name, row.minutes]),
      ...data!.timeByMember.map((row) => ["time_member", row.name, row.minutes]),
      ...data!.overdue.map((row) => ["overdue", `${row.project} ${row.title}`, row.due]),
    ];
    downloadText("pincode-report.csv", "text/csv", [header, ...rows].map((row) => row.map(csvEscape).join(",")).join("\n"));
  }

  return (
    <Page title="Reports" lede="Figures from tasks, time logs, and stored files." actions={
      <>
        <Button variant="outline" onClick={csv}>Export CSV</Button>
        <Button variant="outline" onClick={() => downloadPdf("pincode-report.pdf", "PINCODE IT report", lines)}>Export PDF</Button>
      </>
    }>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Tasks by status</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.tasksByStatus.map((row) => ({ name: labelOf(TASK_STATUS_LABEL, row.status), count: row.count }))}>
                <XAxis dataKey="name" tick={{ fill: "var(--color-muted)", fontSize: 11 }} interval={0} angle={-20} height={50} textAnchor="end" />
                <YAxis allowDecimals={false} tick={{ fill: "var(--color-muted)", fontSize: 11 }} />
                <Tooltip cursor={{ fill: "transparent" }} />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {data.tasksByStatus.map((row, index) => (
                    <Cell key={row.status} fill={row.count === Math.max(...data.tasksByStatus.map((r) => r.count)) && index === data.tasksByStatus.findIndex((r) => r.count === row.count) ? "var(--color-accent)" : "color-mix(in srgb, var(--color-accent) 22%, transparent)"} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Time by project, 30 days</h2>
          {data.timeByProject.length === 0 ? <p className="text-sm text-muted">No time logged.</p> : data.timeByProject.map((row) => (
            <p key={row.name} className="flex justify-between py-1 text-sm"><span>{row.name}</span><span>{minutesLabel(row.minutes)}</span></p>
          ))}
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Time by person, 7 days</h2>
          {data.timeByMember.map((row) => <p key={row.name} className="flex justify-between py-1 text-sm"><span>{row.name}</span><span>{minutesLabel(row.minutes)}</span></p>)}
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold">Overdue</h2>
          {data.overdue.length === 0 ? <p className="text-sm text-muted">None.</p> : data.overdue.map((row) => <p key={row.title + row.due} className="py-1 text-sm">{row.title} · {row.project} · {shortDate(row.due)}</p>)}
          <p className="mt-3 text-xs text-muted">Stored files {bytes(data.storageBytes)}</p>
        </Card>
      </div>
    </Page>
  );
}
