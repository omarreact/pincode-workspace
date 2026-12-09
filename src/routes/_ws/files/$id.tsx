import { createFileRoute } from "@tanstack/react-router";
import { FileDetail } from "@/views/files";

export const Route = createFileRoute("/_ws/files/$id")({
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <FileDetail id={id} />;
}
