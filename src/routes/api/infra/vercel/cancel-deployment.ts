import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/cancel-deployment). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-cancel-deployment");

export const Route = createFileRoute("/api/infra/vercel/cancel-deployment")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
    },
  },
});
