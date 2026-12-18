import { read, ControlPlaneError } from "@/server/infra/control-plane/api";
import { listCloudinaryAssets } from "@/server/infra/media/cloudinary";
import { validKind, validMediaScope } from "@/server/infra/media/policy";

export async function GET(request:Request){
  return read(request,async()=>{
    const url=new URL(request.url);
    const type=url.searchParams.get("kind")||"image";
    const scope=url.searchParams.get("scope")||"admin";
    const cursor=url.searchParams.get("cursor");
    if(!validKind(type))throw new ControlPlaneError(400,"kind","Choose images or videos");
    if(!validMediaScope(scope))throw new ControlPlaneError(400,"scope","Unknown media workspace");
    if(scope==="landbd"&&type==="video")
      throw new ControlPlaneError(400,"scope_kind","LandBD's shared media view supports images only");
    if(cursor!==null&&(cursor.length>512 || !/^[a-zA-Z0-9_+/=-]+$/.test(cursor)))
      throw new ControlPlaneError(400,"cursor","Invalid pagination cursor");
    return {kind:type,scope,...await listCloudinaryAssets(type,cursor||undefined,scope)};
  });
}
