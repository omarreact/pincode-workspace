import { createFileRoute } from "@tanstack/react-router";
import { BoardPage } from "@/views/work";

export const Route = createFileRoute("/_ws/board")({
  validateSearch: (search: Record<string, unknown>) => ({
    project: typeof search.project === "string" ? search.project : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <BoardPage projectId={search.project} onProject={(project) => void navigate({ search: { project } })} />;
}
