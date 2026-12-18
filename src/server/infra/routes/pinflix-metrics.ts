import {getUser} from "@/server/infra/auth.server";
import {day,store} from "@/server/infra/pinflix/metrics";
export const runtime="nodejs";export const dynamic="force-dynamic";
export async function GET(){
 const user=await getUser();if(!user)return Response.json({error:"Unauthorized"},{status:401});
 try{
  const redis=store();const dates=Array.from({length:14},(_,i)=>day(new Date(Date.now()-i*86400000)));
  const days=await Promise.all(dates.map(async date=>({
    date,users:await redis.scard("pinflix:dau:"+date),
    events:(await redis.hgetall("pinflix:events:"+date))||{},
    android:await redis.scard("pinflix:platform:"+date+":android"),
    ios:await redis.scard("pinflix:platform:"+date+":ios")
  })));
  return Response.json({days,totalInstallations:await redis.scard("pinflix:installations"),subscribedDevices:await redis.scard("pinflix:push:tokens"),dataDisclaimer:"Approximate opted-in installations, not verified distinct humans."},{headers:{"Cache-Control":"no-store"}});
 }catch{return Response.json({error:"Analytics storage is not configured"},{status:503});}
}
