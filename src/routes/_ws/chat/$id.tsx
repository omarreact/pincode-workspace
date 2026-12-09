import { createFileRoute } from "@tanstack/react-router";
import { ChatRoom } from "@/views/chat";

export const Route = createFileRoute("/_ws/chat/$id")({
  component: Page,
});

function Page() {
  const { id } = Route.useParams();
  return <ChatRoom id={id} />;
}
