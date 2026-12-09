import { createFileRoute } from "@tanstack/react-router";
import { TasksPage, type TaskSearch } from "@/views/work";

export const Route = createFileRoute("/_ws/tasks")({
  validateSearch: (search: Record<string, unknown>): TaskSearch => ({
    kind: typeof search.kind === "string" ? search.kind : undefined,
    project: typeof search.project === "string" ? search.project : undefined,
    status: typeof search.status === "string" ? search.status : undefined,
    priority: typeof search.priority === "string" ? search.priority : undefined,
    mine: search.mine === "1" ? "1" : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
    task: typeof search.task === "string" ? search.task : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <TasksPage search={search} onSearch={(next) => void navigate({ search: next })} />;
}
