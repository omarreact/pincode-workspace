import { randomUUID } from "node:crypto";
import { ControlPlaneError } from "@/server/infra/control-plane/api";
import {
  CLOUDINARY_MEDIA_PREFIX, MEDIA_SCOPES, buildSignedUpload, parseMediaList,
  type MediaKind, type MediaScope
} from "./policy";

export function cloudinaryConfig(){
  const cloudName=process.env.CLOUDINARY_CLOUD_NAME?.trim()||"";
  const apiKey=process.env.CLOUDINARY_API_KEY?.trim()||"";
  const apiSecret=process.env.CLOUDINARY_API_SECRET||"";
  if (!/^[a-zA-Z0-9_-]{2,100}$/.test(cloudName)||
      !/^[0-9]{5,30}$/.test(apiKey) || apiSecret.length < 12)
    throw new ControlPlaneError(503,"cloudinary_unconfigured",
      "Cloudinary cloud name, API key and secret are not yet configured in Vercel");
  return {cloudName,apiKey,apiSecret};
}
export function cloudinaryConfigured(){
  try {cloudinaryConfig();return true;}catch{return false;}
}
export function createUploadAuthorization(kind:MediaKind){
  const {cloudName,apiKey,apiSecret}=cloudinaryConfig();
  const publicId=CLOUDINARY_MEDIA_PREFIX+randomUUID();
  const timestamp=Math.floor(Date.now()/1000);
  const data=buildSignedUpload(kind,timestamp,publicId,apiSecret);
  return {
    cloudName,apiKey,kind,uploadUrl:"https://api.cloudinary.com/v1_1/"+
      cloudName+"/"+kind+"/upload",
    params:data,
    expiresWithinSeconds:3600,
  };
}
export async function listCloudinaryAssets(kind:MediaKind,cursor?:string,scope:MediaScope="admin"){
  if (!MEDIA_SCOPES[scope].kinds.includes(kind as never))
    throw new ControlPlaneError(400,"media_scope","This media type is not available in the selected project");
  const {cloudName,apiKey,apiSecret}=cloudinaryConfig();
  const url=new URL("https://api.cloudinary.com/v1_1/"+
    cloudName+"/resources/"+kind+"/upload");
  url.searchParams.set("prefix",MEDIA_SCOPES[scope].prefix);
  url.searchParams.set("max_results","40");
  if (cursor) url.searchParams.set("next_cursor",cursor);
  let response:Response;
  try{
    response=await fetch(url,{
      headers:{Authorization:"Basic "+Buffer.from(apiKey+":"+apiSecret).toString("base64"),
        Accept:"application/json"},
      cache:"no-store",signal:AbortSignal.timeout(12000),redirect:"error",
    });
  }catch{
    throw new ControlPlaneError(503,"cloudinary_unreachable",
      "Cloudinary media inventory could not be reached");
  }
  if(!response.ok){
    throw new ControlPlaneError(502,"cloudinary_unavailable",
      "Cloudinary could not return media assets; verify the API credentials and permissions");
  }
  const input:unknown=await response.json().catch(()=>null);
  try{return parseMediaList(input,cloudName,scope);}
  catch{
    throw new ControlPlaneError(502,"cloudinary_response",
      "Cloudinary returned an unexpected media inventory");
  }
}
