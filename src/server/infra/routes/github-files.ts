import {z} from "zod";
import {read,ControlPlaneError} from "@/server/infra/control-plane/api";
import {getBranches,browseRepository} from "@/server/infra/github/file-manager";

const repo=z.string().min(1).max(100).regex(/^[A-Za-z0-9_.-]+$/);
export async function GET(request:Request){
  return read(request,async()=>{
    const q=new URL(request.url).searchParams;
    const repository=repo.safeParse(q.get("repo"));
    if(!repository.success)
      throw new ControlPlaneError(400,"repository","Select an approved GitHub repository");
    const action=q.get("action")||"browse";
    if(action==="branches")return getBranches(repository.data);
    if(action!=="browse")throw new ControlPlaneError(400,"action","Unsupported file action");
    const branch=q.get("branch")||"",path=q.get("path")||"";
    return browseRepository(repository.data,branch,path);
  });
}
