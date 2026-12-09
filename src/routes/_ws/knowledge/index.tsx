import { createFileRoute } from "@tanstack/react-router";
import { KnowledgeIndex } from "@/views/knowledge";

export const Route = createFileRoute("/_ws/knowledge/")({
  validateSearch: (search: Record<string, unknown>): { category?: string; project?: string; q?: string } => ({
    category: typeof search.category === "string" ? search.category : undefined,
    project: typeof search.project === "string" ? search.project : undefined,
    q: typeof search.q === "string" ? search.q : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  return <KnowledgeIndex category={search.category} project={search.project} q={search.q} />;
}
