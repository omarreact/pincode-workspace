import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/files). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-files");

export const Route = createFileRoute("/api/infra/cpanel/files")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
