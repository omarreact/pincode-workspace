import { createFileRoute } from "@tanstack/react-router";

// JSON API for the external dashboard on cPanel. Authenticated with a personal dashboard token (see Settings).
const handle = async ({ request, params }: { request: Request; params: { _splat?: string } }) => {
  const m = await import("@/server/dash-token.server");
  return m.dashApi(request, params._splat ?? "");
};

export const Route = createFileRoute("/api/dash/$")({
  server: { handlers: { GET: handle, POST: handle, OPTIONS: handle } },
});
