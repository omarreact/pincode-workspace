// Ported from the admin app (tests/cloudinary-media.test.mjs); paths mapped by ./paths.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import {createHash} from "node:crypto";
import {
  CLOUDINARY_MEDIA_PREFIX,MEDIA_SCOPES,IMAGE_FORMATS,VIDEO_FORMATS,
  buildSignedUpload,signCloudinaryParams,validKind,validMediaScope,parseMediaList
} from "../../src/server/infra/media/policy.ts";
import {file as read} from "./paths.mjs";

test("Cloudinary upload signature sorts parameters and never publishes API secret",()=>{
  const params={timestamp:"1780000000",public_id:CLOUDINARY_MEDIA_PREFIX+"00000000-0000-4000-8000-000000000000",
    allowed_formats:IMAGE_FORMATS,overwrite:"false",tags:"pincode-admin"};
  const expected=createHash("sha1").update(Object.keys(params).sort().map(k=>k+"="+params[k]).join("&")+"a-very-private-cloudinary-key").digest("hex");
  assert.equal(signCloudinaryParams(params,"a-very-private-cloudinary-key"),expected);
  const signed=buildSignedUpload("image",1780000000,params.public_id,"a-very-private-cloudinary-key");
  assert.equal(signed.signature,expected);
  assert.equal(signed.allowed_formats,IMAGE_FORMATS);
  assert.equal(signed.public_id,params.public_id);
  assert.equal(signed.overwrite,"false");
  assert.ok(!JSON.stringify(signed).includes("a-very-private-cloudinary-key"));
});
test("restricts formats, upload namespaces and resource types",()=>{
  assert.equal(validKind("image"),true);
  assert.equal(validKind("video"),true);
  assert.equal(validKind("raw"),false);
  assert.match(VIDEO_FORMATS,/mp4/);
  assert.throws(()=>buildSignedUpload("image",1780000000,"outside/uuid","a-very-private-cloudinary-key"));
  assert.throws(()=>buildSignedUpload("raw",1780000000,CLOUDINARY_MEDIA_PREFIX+
    "00000000-0000-4000-8000-000000000000","a-very-private-cloudinary-key"));
});
test("inventory returns only valid scoped Cloudinary URLs",()=>{
  const base="https://res.cloudinary.com/my-cloud/";
  const result=parseMediaList({resources:[
    {asset_id:"a1",public_id:CLOUDINARY_MEDIA_PREFIX+"x",
      secure_url:base+"image/upload/v1/pincodeit/admin-media/x",resource_type:"image",bytes:42,format:"png"},
    {asset_id:"a2",public_id:"another-customer/asset",secure_url:base+"image/upload/v1/another-customer/asset",resource_type:"image"},
    {asset_id:"a3",public_id:CLOUDINARY_MEDIA_PREFIX+"secret",
      secure_url:"https://example.org/attack",resource_type:"image"},
    {asset_id:"a4",public_id:CLOUDINARY_MEDIA_PREFIX+"bad",
      secure_url:base+"raw/upload/v1/bad",resource_type:"raw"},
  ],next_cursor:"cursor-1"},"my-cloud");
  assert.deepEqual(result.items.map(x=>x.id),["a1"]);
  assert.equal(result.cursor,"cursor-1");
});
test("media pages and API require admin session and server-only access",()=>{
  const signing=read("app/api/media/sign/route.ts");
  const listing=read("app/api/media/list/route.ts");
  const admin=read("src/views/infra/media.tsx");
  const media=read("components/media/MediaLibrary.tsx");
  const nav=read("src/components/shell.tsx");
  assert.ok(signing.includes("getUser()"));
  assert.ok(signing.includes("getOrigin()"));
  assert.ok(signing.includes("CLOUDINARY_UPLOADS_ENABLED"));
  assert.match(listing,/read\(request/);
  // The page sits inside the /infra layout, which checks infra access; the old admin nav is replaced by the workspace shell.
  assert.match(read("src/views/infra/layout.tsx"),/myInfraAccess/);
  // Same rule as admin: uploads only when Cloudinary is configured and CLOUDINARY_UPLOADS_ENABLED is on.
  assert.match(admin,/canUpload=\{configured && Boolean\(flags\?\.cloudinaryUploads\)\}/);
  assert.match(media,/credentials:"same-origin"/);
  assert.match(nav,/to: "\/infra\/media"/);
  const secrets=read("lib/media/cloudinary.ts");
  assert.ok(!media.includes("process.env.CLOUDINARY_API_SECRET"));
  assert.match(secrets,/process\.env\.CLOUDINARY_API_SECRET/);
});


test("project scope allowlist is explicit and leaves upload namespace unchanged",()=>{
  assert.equal(MEDIA_SCOPES.admin.prefix,CLOUDINARY_MEDIA_PREFIX);
  assert.equal(MEDIA_SCOPES.landbd.prefix,"landbd/");
  assert.deepEqual(MEDIA_SCOPES.landbd.kinds,["image"]);
  assert.equal(validMediaScope("admin"),true);
  assert.equal(validMediaScope("landbd"),true);
  assert.equal(validMediaScope("arbitrary"),false);
  assert.throws(()=>buildSignedUpload("image",1780000000,
    "landbd/00000000-0000-4000-8000-000000000000","a-very-private-cloudinary-key"));
});
test("LandBD scope lists only same-cloud LandBD assets",()=>{
  const base="https://res.cloudinary.com/my-cloud/";
  const results=parseMediaList({resources:[
    {asset_id:"landbd-1",public_id:"landbd/blog/cover-1",resource_type:"image",
      secure_url:base+"image/upload/v1/landbd/blog/cover-1",format:"png",bytes:100},
    {asset_id:"admin-1",public_id:CLOUDINARY_MEDIA_PREFIX+"cover-2",resource_type:"image",
      secure_url:base+"image/upload/v1/pincodeit/admin-media/cover-2"},
    {asset_id:"wrong-account",public_id:"landbd/blog/cover-3",resource_type:"image",
      secure_url:"https://res.cloudinary.com/someone-else/image/upload/v1/landbd/blog/cover-3"}
  ]},"my-cloud","landbd");
  assert.deepEqual(results.items.map(x=>x.id),["landbd-1"]);
});
test("media API never accepts user-defined Cloudinary folder paths",()=>{
  const api=read("app/api/media/list/route.ts");
  const view=read("components/media/MediaLibrary.tsx");
  assert.ok(api.includes("validMediaScope(scope)"));
  assert.ok(api.includes('scope==="landbd"&&type==="video"'));
  assert.ok(view.includes('scope!=="admin"'));
  assert.ok(view.includes('scope==="admin"&&<label'));
});
