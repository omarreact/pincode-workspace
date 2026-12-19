// Ported unchanged from the admin app (app/api/pinflix/events). Public by design: the PinFlix app sends
// consented telemetry. Guard: strict schema, size limit, 15-minute freshness and a per-IP rateLimit().
import {z} from "zod";
import {day,hashInstall,rateLimit,store} from "@/server/infra/pinflix/metrics";
const schema=z.object({
 event:z.enum(["app_open","search","play_started","play_completed","play_error","notification_opt_in"]),
 platform:z.enum(["ios","android"]),
 installId:z.string().min(16).max(100).regex(/^[a-zA-Z0-9-]+$/),
 consent:z.literal(true),
 at:z.number().int().positive(),
 version:z.string().max(24),
 properties:z.record(z.string(),z.union([z.string().max(75),z.number().finite(),z.boolean()])).optional()
}).strict();
export async function POST(req:Request){
 try{
  const raw=await req.text();if(raw.length>3000)return Response.json({error:"Payload too large"},{status:413});
  const parsed=schema.safeParse(JSON.parse(raw));if(!parsed.success)return Response.json({error:"Invalid event"},{status:400});
  const data=parsed.data;if(Math.abs(Date.now()-data.at)>900000)return Response.json({error:"Stale event"},{status:400});
  const redis=store();if(!await rateLimit(redis,req,"events",30))return Response.json({error:"Rate limit"},{status:429});
  const date=day(),id=hashInstall(data.installId),key="pinflix:events:"+date;
  await redis.hincrby(key,data.event,1);
  await redis.sadd("pinflix:dau:"+date,id);
  await redis.sadd("pinflix:platform:"+date+":"+data.platform,id);
  if(data.event==="app_open")await redis.sadd("pinflix:installations",id);
  await Promise.all([redis.expire(key,60*60*24*45),redis.expire("pinflix:dau:"+date,60*60*24*45),redis.expire("pinflix:platform:"+date+":"+data.platform,60*60*24*45)]);
  return Response.json({ok:true},{headers:{"Cache-Control":"no-store"}});
 }catch{return Response.json({error:"Telemetry unavailable"},{status:503});}
}
