import { read } from "@/server/infra/control-plane/api";
import { readCpanelTextFile } from "@/server/infra/cpanel/advanced";


export async function GET(request: Request) {
  return read(request, async () => {
    const file = new URL(request.url).searchParams.get("path") || "";
    return readCpanelTextFile(file);
  });
}
