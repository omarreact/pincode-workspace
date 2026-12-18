import {z} from "zod";
import {NextResponse} from "@/server/infra/next-compat.server";
import {getOrigin,getUser} from "@/server/infra/auth.server";
import {ControlPlaneError} from "@/server/infra/control-plane/api";
import {recordInfra} from "@/server/infra/api.server";
import {createManagedBranch,saveTextFile} from "@/server/infra/github/file-manager";

const repository=z.string().regex(/^[A-Za-z0-9_.-]{1,100}$/);
const branchCreate=z.object({action:z.literal("branch"),repo:repository,
  slug:z.string().min(3).max(46).regex(/^[a-z0-9][a-z0-9-]+$/)}).strict();
const fileUpdate=z.object({action:z.literal("save"),repo:repository,
  branch:z.string().min(1).max(150),
  path:z.string().min(1).max(650),
  content:z.string().max(350_000),
  message:z.string().trim().min(5).max(180),
  create:z.boolean(),expectedSha:z.string().regex(/^[a-f0-9]{40}$/).optional(),
}).strict();
const schema=z.discriminatedUnion("action",[branchCreate,fileUpdate]);
function response(body:unknown,status:number){return NextResponse.json(body,
  {status,headers:{"Cache-Control":"no-store"}});}
export async function POST(request:Request){
  const actor=await getUser();
  if(!actor)return response({error:"Administrator login required"},401);
  let origin:string;
  try{origin=getOrigin();}catch{return response({error:"Application origin not configured"},503);}
  if(request.headers.get("origin")!==origin||request.headers.get("sec-fetch-site")==="cross-site")
    return response({error:"Cross-origin write refused"},403);
  if(process.env.GITHUB_FILE_WRITES_ENABLED!=="true")
    return response({error:"GitHub file editing is disabled until explicitly enabled"},503);
  if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/json")
    return response({error:"JSON required"},415);
  let body:unknown;
  try{
    const raw=await request.text();
    if(raw.length>500_000)return response({error:"Request too large"},413);
    body=JSON.parse(raw);
  }catch{return response({error:"Malformed request"},400);}
  const parsed=schema.safeParse(body);
  if(!parsed.success)return response({error:"Invalid file operation"},400);
  try{
    const result=parsed.data.action==="branch"?
      await createManagedBranch(parsed.data.repo,parsed.data.slug):
      await saveTextFile(parsed.data,actor.id);
    console.info("[github-file-manager] operation",{
      actor:actor.id,repo:parsed.data.repo,operation:parsed.data.action,
      branch:parsed.data.action==="branch"?result.branch:parsed.data.branch,
    });
    await recordInfra(actor.id,"github.files."+parsed.data.action,parsed.data.repo,
      parsed.data.action==="branch"?`Created branch ${result.branch} in ${parsed.data.repo}`:
      `${parsed.data.create?"Created":"Updated"} ${parsed.data.path} on ${parsed.data.branch} in ${parsed.data.repo}`);
    return response(result,parsed.data.action==="branch"?201:200);
  }catch(error){
    if(error instanceof ControlPlaneError)
      return response({error:error.message,code:error.code},error.status);
    return response({error:"GitHub file operation unavailable"},503);
  }
}
