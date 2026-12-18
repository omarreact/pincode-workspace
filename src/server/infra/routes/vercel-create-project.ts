import { createProjectSchema } from "@/server/infra/control-plane/schemas";
import { mutate } from "@/server/infra/control-plane/api";
import { createVercelProject } from "@/server/infra/control-plane/vercel";

export async function POST(request: Request) {
  return mutate(request, createProjectSchema, async (data) => ({
    project: await createVercelProject(data),
  }), 201);
}
