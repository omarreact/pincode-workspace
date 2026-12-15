import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/.well-known/assetlinks.json")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const m = await import("@/server/native.server");
          return await m.assetLinks();
        } catch (error) {
          const message = error instanceof Error ? error.message : "Request failed.";
          const status = error instanceof Error && error.name === "UnauthorizedError" ? 401 : message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
