import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/control-plane/catalog). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/control-plane-catalog");

export const Route = createFileRoute("/api/infra/control-plane/catalog")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
