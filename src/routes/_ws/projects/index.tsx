import { createFileRoute } from "@tanstack/react-router";
import { Projects } from "@/views/projects";

export const Route = createFileRoute("/_ws/projects/")({
  validateSearch: (search: Record<string, unknown>) => ({
    status: typeof search.status === "string" ? search.status : undefined,
    view: typeof search.view === "string" ? search.view : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  return <Projects status={search.status} view={search.view} />;
}
