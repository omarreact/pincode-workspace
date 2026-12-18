import { z } from "zod";
import { mutate, ControlPlaneError } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

const schema = z.object({
  projectId: z.string().regex(/^prj_[A-Za-z0-9]+$/),
  action: z.enum(["pause", "resume"]),
  confirmation: z.literal("I UNDERSTAND"),
}).strict();
export async function POST(request: Request) {
  return mutate(request, schema, async (data) => {
    // Never allow the control plane to pause its own production deployment.
    const selfProject = process.env.CONTROL_PLANE_VERCEL_PROJECT_ID || process.env.VERCEL_PROJECT_ID;
    if (!selfProject) throw new ControlPlaneError(503, "self_project_unconfigured", "Control-plane Vercel project ID is required");
    if (data.projectId === selfProject) {
      throw new ControlPlaneError(403, "self_protection", "Cannot pause the control-plane project");
    }
    await vercelRequest("/v1/projects/" + encodeURIComponent(data.projectId) + "/" + (data.action === "pause" ? "pause" : "unpause"), { method: "POST" });
    return { ok: true, action: data.action, projectId: data.projectId };
  });
}
