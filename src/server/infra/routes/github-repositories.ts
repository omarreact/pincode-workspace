import { read } from "@/server/infra/control-plane/api";
import { getRepositoryCatalog } from "@/server/infra/github/repositories";

// The existing admin-session guard is required before returning private metadata.
// No browser-supplied owner, API URL or token is accepted.
export async function GET(request: Request) {
  return read(request, getRepositoryCatalog);
}
