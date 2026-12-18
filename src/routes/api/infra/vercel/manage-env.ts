import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/manage-env). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-manage-env");

export const Route = createFileRoute("/api/infra/vercel/manage-env")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
