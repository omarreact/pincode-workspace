import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/files/content")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { handleDownload } = await import("@/server/files-http.server");
          return await handleDownload(request);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Download failed.";
          const status = message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
