import { createFileRoute } from "@tanstack/react-router";

// Feature flags for the Infrastructure pages (booleans only). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/flags");

export const Route = createFileRoute("/api/infra/flags")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
