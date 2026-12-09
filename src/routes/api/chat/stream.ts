import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/api/chat/stream")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        try {
          const { userFromRequest } = await import("@/server/files-http.server");
          const { syncChannel } = await import("@/server/comms.server");
          const userId = await userFromRequest(request);
          const channelId = new URL(request.url).searchParams.get("channelId") ?? "";
          let after = new URL(request.url).searchParams.get("after") ?? "";
          let fingerprint = "";
          const encoder = new TextEncoder();
          let timer: ReturnType<typeof setInterval> | undefined;
          const stream = new ReadableStream({
            start(controller) {
              const send = (event: unknown) => {
                controller.enqueue(encoder.encode(`data: ${JSON.stringify(event)}\n\n`));
              };
              const tick = async () => {
                try {
                  const sync = await syncChannel(userId, channelId, after);
                  if (sync.messages.length || sync.fingerprint !== fingerprint) {
                    after = sync.serverTime;
                    fingerprint = sync.fingerprint;
                    send({ type: "sync", ...sync });
                  } else {
                    send({ type: "ping", serverTime: sync.serverTime });
                  }
                } catch (error) {
                  send({ type: "error", message: error instanceof Error ? error.message : "Chat sync failed." });
                  clearInterval(timer);
                  controller.close();
                }
              };
              void tick();
              timer = setInterval(() => void tick(), 2000);
              request.signal.addEventListener("abort", () => {
                clearInterval(timer);
                try {
                  controller.close();
                } catch {
                  // already closed
                }
              });
            },
            cancel() {
              clearInterval(timer);
            },
          });
          return new Response(stream, {
            headers: {
              "content-type": "text/event-stream",
              "cache-control": "no-cache, no-transform",
              connection: "keep-alive",
            },
          });
        } catch (error) {
          const message = error instanceof Error ? error.message : "Chat stream failed.";
          const status = message === "Unauthorized" ? 401 : 400;
          return Response.json({ error: message }, { status });
        }
      },
    },
  },
});
