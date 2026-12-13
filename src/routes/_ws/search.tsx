import { createFileRoute } from "@tanstack/react-router";
import { SearchPage } from "@/views/search";

export const Route = createFileRoute("/_ws/search")({
  validateSearch: (s: Record<string, unknown>): { q: string } => ({ q: typeof s.q === "string" ? s.q : "" }),
  component: Page,
});

function Page() {
  return <SearchPage q={Route.useSearch().q} />;
}
