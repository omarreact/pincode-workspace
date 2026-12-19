// Ported unchanged from the admin app (app/api/pinflix/sync). Called by the Vercel cron (vercel.json).
// Guard: authorized() compares the Bearer header with CRON_SECRET in constant time.
import {store} from "@/server/infra/pinflix/metrics";
import {timingSafeEqual} from "node:crypto";
function authorized(req:Request){
 const expected=process.env.CRON_SECRET;
 if(!expected||expected.length<24)return false;
 const received=req.headers.get("authorization")||"";
 const expectedHeader="Bearer "+expected;
 return Buffer.byteLength(received)===Buffer.byteLength(expectedHeader) && timingSafeEqual(Buffer.from(received),Buffer.from(expectedHeader));
}
type Item={id:string;title:string};
async function current(kind:"movie"|"series"){
 const ctrl=new AbortController();const timer=setTimeout(()=>ctrl.abort(),16000);
 try{
  const endpoint="https://pinflix.pincodeit.com/api/catalogue/?kind="+kind+"&page=1";
  const response=await fetch(endpoint,{signal:ctrl.signal,headers:{Accept:"application/json"},cache:"no-store"});
  if(!response.ok)throw new Error("Source not reachable");
  const body=await response.json();
  if(body.stale||body.offlineMode||!Array.isArray(body.items))throw new Error("Catalogue is stale");
  return (body.items as Item[]).filter(v=>/^(movie|series)-\d+$/.test(v.id)&&typeof v.title==="string").slice(0,100);
 }finally{clearTimeout(timer);}
}
export async function GET(req:Request){
 if(!authorized(req))return Response.json({error:"Unauthorized"},{status:401});
 try{
  const redis=store();
  const results=await Promise.all([current("movie"),current("series")]);
  const fresh:Item[]=[];
  for(let i=0;i<2;i++){
   const kind=i===0?"movie":"series";
   const titles=results[i];
   const key="pinflix:catalogue:seen:"+kind;
   const initialized=await redis.get<number>("pinflix:catalogue:initialized:"+kind);
   for(const item of titles){
    const added=await redis.sadd(key,item.id);
    if(initialized&&added>0)fresh.push(item);
   }
   if(!initialized)await redis.set("pinflix:catalogue:initialized:"+kind,1);
  }
  const subscribers=await redis.smembers<string[]>("pinflix:push:tokens");
  if(fresh.length&&subscribers.length){
   const name=fresh.length===1?fresh[0].title:fresh.length+" new titles";
   const batch=subscribers.slice(0,2000);
   for(let start=0;start<batch.length;start+=100){
    const items=batch.slice(start,start+100).map(to=>({to,title:"New on PinFlix",body:name,data:{contentId:fresh.length===1?fresh[0].id:""}}));
    const response=await fetch("https://exp.host/--/api/v2/push/send",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(items),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new Error("Push service rejected batch");
   }
  }
  return Response.json({checked:results.map(x=>x.length),newTitles:fresh.length,subscribers:subscribers.length});
 }catch{return Response.json({error:"Monitoring source unavailable"},{status:503});}
}
