import { createRepoSchema } from "@/server/infra/control-plane/schemas";
import { mutate } from "@/server/infra/control-plane/api";
import { createRepository } from "@/server/infra/control-plane/github";
export async function POST(request: Request) {
  return mutate(request, createRepoSchema, async (data) => ({
    repository: await createRepository(data),
  }), 201);
}
