import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/env). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-env");

export const Route = createFileRoute("/api/infra/agency/projects/env")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
