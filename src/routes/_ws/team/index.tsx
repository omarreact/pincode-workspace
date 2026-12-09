import { createFileRoute } from "@tanstack/react-router";
import { TeamPage } from "@/views/people";

export const Route = createFileRoute("/_ws/team/")({
  validateSearch: (search: Record<string, unknown>) => ({
    tab: typeof search.tab === "string" ? search.tab : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  return <TeamPage tab={search.tab} />;
}
