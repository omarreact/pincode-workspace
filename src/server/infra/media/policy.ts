import { createHash } from "node:crypto";

export const CLOUDINARY_MEDIA_PREFIX = "pincodeit/admin-media/";
/**
 * Read scopes may share ONE Cloudinary account. Never route uploads into another
 * application's namespace or treat a namespace as another account credential.
 */
export const MEDIA_SCOPES = {
  admin: {prefix: CLOUDINARY_MEDIA_PREFIX, label: "PINCODE IT", kinds: ["image", "video"]},
  landbd: {prefix: "landbd/", label: "LandBD", kinds: ["image"]},
} as const;
export type MediaScope = keyof typeof MEDIA_SCOPES;
export const validMediaScope = (value: unknown): value is MediaScope =>
  value === "admin" || value === "landbd";
export const IMAGE_FORMATS = "jpg,jpeg,png,webp,avif";
export const VIDEO_FORMATS = "mp4,webm,mov";
export const IMAGE_MAX_BYTES = 15 * 1024 * 1024;
export const VIDEO_MAX_BYTES = 75 * 1024 * 1024;
export type MediaKind = "image" | "video";
export const validKind = (kind: unknown): kind is MediaKind =>
  kind === "image" || kind === "video";

/** Cloudinary Upload API's SHA-1 signature, not HMAC. */
export function signCloudinaryParams(params: Readonly<Record<string,string|number>>, apiSecret:string){
  if (!apiSecret || apiSecret.length < 12) throw new Error("Cloudinary secret unavailable");
  const input = Object.entries(params)
    .filter(([key,value]) => !["file","api_key","cloud_name","resource_type","signature"].includes(key) &&
      value !== undefined && value !== "")
    .sort(([a],[b]) => a.localeCompare(b))
    .map(([key,value])=>key+"="+String(value)).join("&");
  return createHash("sha1").update(input + apiSecret).digest("hex");
}
export function buildSignedUpload(
  kind: MediaKind, timestamp:number, publicId:string, secret:string,
){
  if(!validKind(kind)||!Number.isSafeInteger(timestamp)||timestamp < 1 ||
     !/^pincodeit\/admin-media\/[0-9a-f-]{36}$/.test(publicId))
    throw new Error("Invalid upload parameters");
  const params={
    allowed_formats:kind==="image"?IMAGE_FORMATS:VIDEO_FORMATS,
    overwrite:"false",
    public_id:publicId,
    tags:"pincode-admin",
    timestamp:String(timestamp),
  };
  return { ...params, signature:signCloudinaryParams(params,secret) };
}
export function parseMediaList(input:unknown,cloudName:string,scope:MediaScope="admin"){
  if(!input || typeof input!=="object" || !("resources" in input) ||
     !Array.isArray((input as {resources:unknown}).resources))
    throw new Error("Unexpected Cloudinary response");
  const data=input as {resources:Array<Record<string,unknown>>;next_cursor?:unknown};
  const origin="https://res.cloudinary.com/"+cloudName+"/";
  const items=data.resources.filter(v=>typeof v.public_id==="string"&&
    v.public_id.startsWith(MEDIA_SCOPES[scope].prefix)&&
    typeof v.secure_url==="string"&&v.secure_url.startsWith(origin)&&
    (v.resource_type==="image"||v.resource_type==="video")).slice(0,40)
    .map(v=>({
      id:String(v.asset_id || v.public_id),
      publicId:String(v.public_id),
      url:String(v.secure_url),
      resourceType:v.resource_type as MediaKind,
      bytes:typeof v.bytes==="number"?v.bytes:0,
      format:typeof v.format==="string"?v.format:"",
      width:typeof v.width==="number"?v.width:null,
      height:typeof v.height==="number"?v.height:null,
      duration:typeof v.duration==="number"?v.duration:null,
      createdAt:typeof v.created_at==="string"?v.created_at:"",
    }));
  const cursor=typeof data.next_cursor==="string"&&data.next_cursor.length<=512?
    data.next_cursor:null;
  return {items,cursor};
}
