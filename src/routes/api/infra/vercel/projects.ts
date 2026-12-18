import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/vercel/projects). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/vercel-projects");

export const Route = createFileRoute("/api/infra/vercel/projects")({
  server: {
    handlers: {
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
