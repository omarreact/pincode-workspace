import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/projects/provision/status). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/projects-provision-status");

export const Route = createFileRoute("/api/infra/projects/provision/status")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
