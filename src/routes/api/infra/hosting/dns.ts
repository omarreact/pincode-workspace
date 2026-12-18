import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/hosting/dns). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/hosting-dns");

export const Route = createFileRoute("/api/infra/hosting/dns")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
