import { Redis } from "@upstash/redis";
import { createHmac } from "node:crypto";
export function store(){
 if(!process.env.UPSTASH_REDIS_REST_URL||!process.env.UPSTASH_REDIS_REST_TOKEN)throw new Error("Redis analytics storage is not configured.");
 return Redis.fromEnv();
}
export const day=(d=new Date())=>d.toISOString().slice(0,10);
export function hashInstall(raw:string){
 const pepper=process.env.PINFLIX_ANALYTICS_PEPPER;
 if(!pepper||pepper.length<32)throw new Error("Analytics identifier pepper is not configured.");
 return createHmac("sha256",pepper).update(raw).digest("hex");
}
export async function rateLimit(redis:Redis,request:Request,prefix:string,max:number){
 const ip=(request.headers.get("x-forwarded-for")||"unknown").split(",")[0]?.trim()||"unknown";
 const secret=process.env.PINFLIX_ANALYTICS_PEPPER;
 if(!secret||secret.length<32)throw new Error("Analytics rate limit is not configured.");
 const hashed=createHmac("sha256",secret).update(ip).digest("hex").slice(0,20);
 const key="pinflix:ratelimit:"+prefix+":"+hashed;
 const count=await redis.incr(key);
 if(count===1)await redis.expire(key,60);
 return count<=max;
}
