// Ported unchanged from the admin app (app/api/pinflix/devices). Public by design: the PinFlix app registers
// Expo push tokens with consent. Guard: strict schema, size limit and a per-IP rateLimit().
import {z} from "zod";
import {rateLimit,store} from "@/server/infra/pinflix/metrics";
const schema=z.object({token:z.string().min(18).max(250).regex(/^ExponentPushToken\[[^\]]+\]$/),platform:z.enum(["ios","android"]),consent:z.literal(true)});
export async function POST(req:Request){
 try{
  const body=await req.text();if(body.length>600)return Response.json({error:"Invalid body"},{status:413});
  const p=schema.safeParse(JSON.parse(body));if(!p.success)return Response.json({error:"Invalid registration"},{status:400});
  const redis=store();if(!await rateLimit(redis,req,"devices",6))return Response.json({error:"Rate limit"},{status:429});
  await redis.sadd("pinflix:push:tokens",p.data.token);
  return Response.json({ok:true},{headers:{"Cache-Control":"no-store"}});
 }catch{return Response.json({error:"Push registration unavailable"},{status:503});}
}
export async function DELETE(req:Request){
 try{
  const data=schema.safeParse(await req.json());if(!data.success)return Response.json({error:"Invalid request"},{status:400});
  const redis=store();if(!await rateLimit(redis,req,"devices",8))return Response.json({error:"Rate limit"},{status:429});
  await redis.srem("pinflix:push:tokens",data.data.token);
  return Response.json({ok:true});
 }catch{return Response.json({error:"Unavailable"},{status:503});}
}
