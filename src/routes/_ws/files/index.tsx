import { createFileRoute } from "@tanstack/react-router";
import { FilesPage } from "@/views/files";

export const Route = createFileRoute("/_ws/files/")({
  validateSearch: (search: Record<string, unknown>): { view?: string; folder?: string; project?: string } => ({
    view: typeof search.view === "string" ? search.view : undefined,
    folder: typeof search.folder === "string" ? search.folder : undefined,
    project: typeof search.project === "string" ? search.project : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  return <FilesPage view={search.view} folder={search.folder} project={search.project} />;
}
