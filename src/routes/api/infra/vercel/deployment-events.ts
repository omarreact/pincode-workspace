import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/deployment-events). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-deployment-events");

export const Route = createFileRoute("/api/infra/vercel/deployment-events")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
