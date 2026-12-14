import { createFileRoute } from "@tanstack/react-router";

const none = () => new Response(null, { status: 404, headers: { "cache-control": "private, max-age=60" } });

export const Route = createFileRoute("/api/avatar/$userId")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        try {
          const { requireUserId } = await import("@/lib/auth/verify.server");
          await requireUserId();
          const { db } = await import("@/server/kit.server");
          const sql = await db();
          const rows = await sql<{ avatar_url: string | null }>`select avatar_url from members where user_id = ${params.userId}`;
          const url = rows[0]?.avatar_url ?? "";
          const m = /^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/.exec(url);
          if (!m) return none();
          const bytes = Buffer.from(m[2], "base64");
          return new Response(bytes, {
            status: 200,
            headers: { "content-type": m[1], "cache-control": "private, max-age=300", "x-content-type-options": "nosniff" },
          });
        } catch {
          return new Response(null, { status: 401 });
        }
      },
    },
  },
});
