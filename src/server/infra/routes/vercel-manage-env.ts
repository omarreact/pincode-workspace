import { z } from "zod";
import { environmentSchema, manageEnvSchema } from "@/server/infra/control-plane/schemas";
import { mutate, read } from "@/server/infra/control-plane/api";
import { vercelRequest } from "@/server/infra/control-plane/vercel";

const projectId = z.string().min(2).max(100).regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/);

export async function GET(request: Request) {
  return read(request, async () => {
    const id = projectId.parse(new URL(request.url).searchParams.get("projectId"));
    const response = await vercelRequest<{ envs: Array<{ id: string; key: string; target: string[]; type?: string }> }>(
      "/v10/projects/" + encodeURIComponent(id) + "/env");
    // Never return values of private environment variables in the browser.
    return { envs: (response.envs ?? []).map(e => ({ id: e.id, key: e.key, target: e.target, type: e.type })) };
  });
}

export async function POST(request: Request) {
  return mutate(request, manageEnvSchema, async (data) => {
    const base = "/v10/projects/" + encodeURIComponent(data.projectId) + "/env";
    if (data.action === "delete") {
      await vercelRequest(base + "/" + encodeURIComponent(data.envId), { method: "DELETE" });
      return { ok: true, action: "deleted" };
    }
    const body: z.infer<typeof environmentSchema> = data.env;
    const response = data.action === "create"
      ? await vercelRequest<{ id?: string }>(base, { method: "POST", body })
      : await vercelRequest<{ id?: string }>(base + "/" + encodeURIComponent(data.envId), { method: "PATCH", body });
    return { ok: true, action: data.action, id: response.id ?? (data.action === "update" ? data.envId : undefined) };
  });
}
