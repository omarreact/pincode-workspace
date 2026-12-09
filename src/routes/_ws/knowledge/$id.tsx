import { createFileRoute } from "@tanstack/react-router";
import { DocEditor } from "@/views/knowledge";

export const Route = createFileRoute("/_ws/knowledge/$id")({
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <DocEditor id={id} />;
}
