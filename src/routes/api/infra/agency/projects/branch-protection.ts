import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/branch-protection). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-branch-protection");

export const Route = createFileRoute("/api/infra/agency/projects/branch-protection")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
