import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/files/chunk")({
  server: {
    handlers: {
      PUT: async ({ request }) => {
        try {
          const { handleUploadChunk } = await import("@/server/files-http.server");
          return await handleUploadChunk(request);
        } catch (error) {
          const message = error instanceof Error ? error.message : "Upload failed.";
          const status = message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
