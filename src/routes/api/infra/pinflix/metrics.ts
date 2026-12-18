import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/pinflix/metrics). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/pinflix-metrics");

export const Route = createFileRoute("/api/infra/pinflix/metrics")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(),
    },
  },
});
