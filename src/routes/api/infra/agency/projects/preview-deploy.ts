import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/preview-deploy). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-preview-deploy");

export const Route = createFileRoute("/api/infra/agency/projects/preview-deploy")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
