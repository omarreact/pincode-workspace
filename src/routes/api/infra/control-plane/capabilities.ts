import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/control-plane/capabilities). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/control-plane-capabilities");

export const Route = createFileRoute("/api/infra/control-plane/capabilities")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
