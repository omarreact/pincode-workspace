import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/deploy). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-deploy");

export const Route = createFileRoute("/api/infra/vercel/deploy")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
