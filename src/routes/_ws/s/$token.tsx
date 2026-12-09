import { createFileRoute } from "@tanstack/react-router";
import { SharePage } from "@/views/share";

export const Route = createFileRoute("/_ws/s/$token")({
  component: Page,
});

function Page() {
  const { token } = Route.useParams();
  return <SharePage token={token} />;
}
