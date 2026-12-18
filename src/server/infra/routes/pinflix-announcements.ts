import {getOrigin,getUser} from "@/server/infra/auth.server";
import {store} from "@/server/infra/pinflix/metrics";
import {recordInfra} from "@/server/infra/api.server";
import {z} from "zod";
export const runtime="nodejs";export const dynamic="force-dynamic";
const schema=z.object({title:z.string().min(4).max(75),body:z.string().min(6).max(180),contentId:z.string().regex(/^(movie|series)-\d+$/).optional()}).strict();
export async function POST(req:Request){
 const user=await getUser();if(!user)return Response.json({error:"Unauthorized"},{status:401});
 try{
  if(req.headers.get("origin")!==getOrigin()||req.headers.get("sec-fetch-site")==="cross-site")return Response.json({error:"Cross-origin write refused"},{status:403});
  if(req.headers.get("content-type")?.split(";")[0].trim()!=="application/json")return Response.json({error:"JSON required"},{status:415});
  const raw=await req.text();if(Buffer.byteLength(raw)>4096)return Response.json({error:"Announcement too large"},{status:413});
  let body:unknown;try{body=JSON.parse(raw);}catch{return Response.json({error:"Invalid JSON"},{status:400});}
  const data=schema.safeParse(body);if(!data.success)return Response.json({error:"Invalid announcement"},{status:400});
  const redis=store();const tokens=await redis.smembers<string[]>("pinflix:push:tokens");
  if(tokens.length>5000)return Response.json({error:"Batch exceeds safe limit"},{status:413});
  let sent=0;let rejected=0;
  for(let i=0;i<tokens.length;i+=100){
   const items=tokens.slice(i,i+100).map(to=>({to,title:data.data.title,body:data.data.body,sound:"default",data:{contentId:data.data.contentId||""}}));
   const result=await fetch("https://exp.host/--/api/v2/push/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(items),signal:AbortSignal.timeout(15000)});
   if(!result.ok){rejected+=items.length;continue;}
   const json=await result.json();const statuses=Array.isArray(json.data)?json.data:[];
   const accepted=statuses.slice(0,items.length).filter((x:{status?:string}|null)=>x?.status==="ok").length;
   sent+=accepted;rejected+=items.length-accepted;
  }
  await recordInfra(user.id,"pinflix.announcement","pinflix","sent="+sent+" rejected="+rejected+" title="+data.data.title);
  return Response.json({sent,rejected,subscribed:tokens.length});
 }catch{return Response.json({error:"Notification service unavailable. Delivery may be partial; check before sending again."},{status:503});}
}
