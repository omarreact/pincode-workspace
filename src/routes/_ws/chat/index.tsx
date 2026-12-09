import { createFileRoute } from "@tanstack/react-router";
import { ChatIndex } from "@/views/chat";

export const Route = createFileRoute("/_ws/chat/")({
  validateSearch: (search: Record<string, unknown>) => ({
    scope: typeof search.scope === "string" ? search.scope : undefined,
  }),
  component: Page,
});

function Page() {
  const search = Route.useSearch();
  return <ChatIndex scope={search.scope} />;
}
