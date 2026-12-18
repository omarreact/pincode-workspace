import { createFileRoute } from "@tanstack/react-router";

// Ported from the admin app (app/api/agency/projects/figma). The handler checks the caller itself.
const load = () => import("@/server/infra/routes/agency-projects-figma");

export const Route = createFileRoute("/api/infra/agency/projects/figma")({
  server: {
    handlers: {
      POST: async ({ request }) => (await load()).POST(request),
      GET: async ({ request }) => (await load()).GET(request),
    },
  },
});
