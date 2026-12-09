import { createFileRoute } from "@tanstack/react-router";
import { PersonPage } from "@/views/people";

export const Route = createFileRoute("/_ws/team/$id")({
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <PersonPage id={id} />;
}
