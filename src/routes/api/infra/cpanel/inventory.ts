import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/inventory). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-inventory");

export const Route = createFileRoute("/api/infra/cpanel/inventory")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
