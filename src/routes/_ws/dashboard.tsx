import { createFileRoute } from "@tanstack/react-router";
import { Dashboard, type DashboardSearch } from "@/views/dashboard";

export const Route = createFileRoute("/_ws/dashboard")({
  validateSearch: (search: Record<string, unknown>): DashboardSearch => ({
    scope: search.scope === "mine" ? "mine" : undefined,
    project: typeof search.project === "string" ? search.project : undefined,
    member: typeof search.member === "string" ? search.member : undefined,
    status: typeof search.status === "string" ? search.status : undefined,
    from: typeof search.from === "string" ? search.from : undefined,
    to: typeof search.to === "string" ? search.to : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  return <Dashboard search={search} onSearch={(next) => void navigate({ search: next })} />;
}
