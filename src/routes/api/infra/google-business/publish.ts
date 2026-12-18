import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/google-business/publish). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/google-business-publish");

export const Route = createFileRoute("/api/infra/google-business/publish")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
