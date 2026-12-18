import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/management). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-management");

export const Route = createFileRoute("/api/infra/agency/projects/management")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
