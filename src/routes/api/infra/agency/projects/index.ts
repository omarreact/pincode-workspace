import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects");

export const Route = createFileRoute("/api/infra/agency/projects/")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
