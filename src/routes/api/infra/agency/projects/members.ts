import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/members). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-members");

export const Route = createFileRoute("/api/infra/agency/projects/members")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
