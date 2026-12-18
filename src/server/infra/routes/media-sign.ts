import {NextResponse} from "@/server/infra/next-compat.server";
import {z} from "zod";
import {getOrigin,getUser} from "@/server/infra/auth.server";
import {recordInfra} from "@/server/infra/api.server";
import {ControlPlaneError} from "@/server/infra/control-plane/api";
import {createUploadAuthorization} from "@/server/infra/media/cloudinary";

const input=z.object({kind:z.enum(["image","video"])}).strict();
const response=(body:unknown,status=200)=>NextResponse.json(body,{
  status,headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}
});
export async function POST(request:Request){
  const actor=await getUser();
  if(!actor)return response({error:"Administrator sign-in required"},401);
  let origin:string;
  try{origin=getOrigin();}catch{return response({error:"Application origin not configured"},503);}
  if(request.headers.get("origin")!==origin ||
     request.headers.get("sec-fetch-site")==="cross-site")
    return response({error:"Cross-origin media uploads are not allowed"},403);
  if(request.headers.get("content-type")?.split(";")[0].trim()!=="application/json")
    return response({error:"JSON required"},415);
  if(process.env.CLOUDINARY_UPLOADS_ENABLED!=="true")
    return response({error:"Cloudinary uploads are disabled until approved"},503);
  let data:unknown;
  try{
    const text=await request.text();
    if(text.length>1024)return response({error:"Invalid upload request"},413);
    data=JSON.parse(text);
  }catch{return response({error:"Invalid JSON"},400);}
  const parsed=input.safeParse(data);
  if(!parsed.success)return response({error:"Choose images or videos"},400);
  try{
    const signed=createUploadAuthorization(parsed.data.kind);
    console.info("[media] Issued signed Cloudinary upload",{
      actorId:actor.id,kind:parsed.data.kind
    });
    // Shared activity feed: who started an upload and of what kind. No signature or key is logged.
    await recordInfra(actor.id,"media.upload","cloudinary",
      "Infrastructure: signed a Cloudinary "+parsed.data.kind+" upload");
    return response(signed);
  }catch(error){
    if(error instanceof ControlPlaneError)
      return response({error:error.message,code:error.code},error.status);
    return response({error:"Media signing unavailable"},503);
  }
}
