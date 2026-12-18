import { createFileRoute } from "@tanstack/react-router";

// Live deployment summary for the Infrastructure overview. The handler checks the caller itself.
const load = () => import("@/server/infra/routes/monitoring");

export const Route = createFileRoute("/api/infra/monitoring")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
