import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/files/upload")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const { handleUploadInit } = await import("@/server/files-http.server");
          return await handleUploadInit(request);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upload failed.";
          const status = message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
