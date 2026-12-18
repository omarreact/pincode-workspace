import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/backups). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-backups");

export const Route = createFileRoute("/api/infra/cpanel/backups")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
