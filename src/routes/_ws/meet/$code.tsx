import { createFileRoute } from "@tanstack/react-router";
import { MeetRoom } from "@/views/meet";

export const Route = createFileRoute("/_ws/meet/$code")({
  validateSearch: (search: Record<string, unknown>) => ({
    audio: typeof search.audio === "string" ? search.audio : undefined,
  }),
  component: Page,
});

function Page() {
  const { code } = Route.useParams();
  const { audio } = Route.useSearch();
  return <MeetRoom key={code} code={code} audioOnly={audio === "1"} />;
}
