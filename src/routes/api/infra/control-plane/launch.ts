import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/control-plane/launch). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/control-plane-launch");

export const Route = createFileRoute("/api/infra/control-plane/launch")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
