import { Redis } from "@upstash/redis";
export async function protectGBPMutation(id: string, action: "post" | "location") {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) throw new Error("Rate limiter not configured");
  const redis = new Redis({ url, token });
  const day = new Date().toISOString().slice(0, 10);
  const key = "pincode:gbp:v1:" + action + ":" + id + ":" + day;
  const count = await redis.incr(key);
  if (count === 1) await redis.expire(key, 86400);
  if (typeof count !== "number" || count > (action === "post" ? 5 : 3)) throw new Error("Daily Google Business mutation limit reached");
}
