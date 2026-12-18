import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/my-tenants). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-my-tenants");

export const Route = createFileRoute("/api/infra/agency/my-tenants")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(),
    },
  },
});
