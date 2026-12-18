import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/stage). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-stage");

export const Route = createFileRoute("/api/infra/agency/projects/stage")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
