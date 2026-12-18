import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/cpanel/file-content). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/cpanel-file-content");

export const Route = createFileRoute("/api/infra/cpanel/file-content")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
