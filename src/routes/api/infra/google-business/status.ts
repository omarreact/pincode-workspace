import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/google-business/status). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/google-business-status");

export const Route = createFileRoute("/api/infra/google-business/status")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(),
    },
  },
});
