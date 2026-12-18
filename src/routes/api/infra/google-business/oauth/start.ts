import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/google-business/oauth/start). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/google-business-oauth-start");

export const Route = createFileRoute("/api/infra/google-business/oauth/start")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(),
    },
  },
});
