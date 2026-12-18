import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/ai/assist). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/ai-assist");

export const Route = createFileRoute("/api/infra/ai/assist")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
