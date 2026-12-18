import { read } from "@/server/infra/control-plane/api";
import { listCpanelFiles } from "@/server/infra/cpanel/service";


export async function GET(request: Request) {
  return read(request, () => {
    const path = new URL(request.url).searchParams.get("path") || "public_html";
    return listCpanelFiles(path);
  });
}
