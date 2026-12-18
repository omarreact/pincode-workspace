import { z } from "zod";
import { read } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";
const deploymentId = z.string().regex(/^dpl_[A-Za-z0-9]+$/);

export async function GET(request: Request) {
  return read(request, async () => {
    const id = deploymentId.parse(new URL(request.url).searchParams.get("deploymentId"));
    const events = await vercelRequest<unknown>(
      "/v3/deployments/" + encodeURIComponent(id) + "/events",
      { params: { limit: "100", direction: "backward" } },
    );
    // Deployment logs are private administrator data and must not be cached.
    return { events };
  });
}
