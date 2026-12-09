import { createFileRoute } from "@tanstack/react-router";
import { ProjectDetail } from "@/views/project-detail";

export const Route = createFileRoute("/_ws/projects/$id")({
  validateSearch: (search: Record<string, unknown>): { tab?: string; task?: string } => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
    task: typeof search.task === "string" ? search.task : undefined,
  }),
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <ProjectDetail id={id} tab={search.tab || "overview"} taskId={search.task} onTab={(tab) => void navigate({ search: { tab, task: undefined } })} />;
}
