import { z } from "zod";
import { mutate } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

const schema = z.object({
  deploymentId: z.string().regex(/^dpl_[A-Za-z0-9]+$/),
  confirmation: z.literal("CANCEL"),
}).strict();
export async function POST(request: Request) {
  return mutate(request, schema, async data => {
    await vercelRequest("/v12/deployments/" + encodeURIComponent(data.deploymentId) + "/cancel", { method: "PATCH" });
    return { ok: true, deploymentId: data.deploymentId };
  });
}
