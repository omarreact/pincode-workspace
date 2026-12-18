import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/google-business/ai-format). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/google-business-ai-format");

export const Route = createFileRoute("/api/infra/google-business/ai-format")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
