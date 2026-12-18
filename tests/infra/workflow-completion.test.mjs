// Ported from the admin app (tests/workflow-completion.test.mjs); paths mapped by ./paths.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
const require=createRequire(import.meta.url);
import { teamPath } from "./paths.mjs";
// Admin import names used as mock keys map to where those modules live in the workspace.
const teamImport=name=>name==="next/server"?"@/server/infra/next-compat.server":name==="@/lib/auth"?"@/server/infra/auth.server":name==="@/lib/control-plane/api"?"@/server/infra/control-plane/api":name==="@/types/agency"?"@/server/infra/types/agency":name.startsWith("@/lib/")?"@/server/infra/"+name.slice(6):name;
function load(path,admDeps={}){const deps=Object.fromEntries(Object.entries(admDeps).map(([k,v])=>[teamImport(k),v]));const code=ts.transpileModule(readFileSync(new URL("../../"+teamPath(path),import.meta.url),"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;const module={exports:{}};new Function("require","module","exports",code)(name=>Object.hasOwn(deps,name)?deps[name]:require(name),module,module.exports);return module.exports;}
const next={NextResponse:{json:(body,init)=>Response.json(body,init)}};
const origin="https://admin.example.test";
const request=(body={},headers={})=>new Request(origin+"/api/test",{method:"POST",headers:{origin,"content-type":"application/json",...headers},body:JSON.stringify(body)});
test("lifecycle choices respect the original transition graph and project roles",()=>{
 const stages=load("lib/agency/stages.ts");const {allowedProjectStages:allowed}=load("lib/agency/project-policy.ts",{"./stages":stages});
 assert.deepEqual(allowed("Discovery","admin"),["UI/UX Design"]);
 assert.deepEqual(allowed("Discovery","project_manager"),["UI/UX Design"]);
 assert.deepEqual(allowed("Discovery","developer"),[]);
 assert.deepEqual(allowed("UI/UX Design","designer"),["In Development"]);
 assert.deepEqual(allowed("Client Review","developer"),["In Development"]);
 for(const state of Object.keys(stages.transitions))assert.deepEqual(allowed(state,"client"),[]);
});
test("project mutations fail closed for identity, role, origin, rollout flag and content type",async()=>{
 let actor=null;const api=load("lib/agency/operations-server.ts",{"server-only":{},"next/server":next,"@/lib/auth":{getOrigin:()=>origin},"@/lib/agency/firebase-admin":{},"@/lib/agency/permissions":{getActor:async()=>actor}});
 const denied=(req,status)=>assert.rejects(()=>api.projectMutationActor(req,["admin"]),e=>e.status===status);
 await denied(request(),401);actor={uid:"a",role:"client"};await denied(request(),403);actor.role="admin";
 await denied(request({}, {origin:"https://other.test"}),403);
 const before=process.env.AGENCY_OPERATIONS_ENABLED;
 try{delete process.env.AGENCY_OPERATIONS_ENABLED;await denied(request(),503);process.env.AGENCY_OPERATIONS_ENABLED="true";await denied(request({}, {"content-type":"text/plain"}),415);await denied(request({}, {"sec-fetch-site":"cross-site"}),403);assert.equal(await api.projectMutationActor(request(),["admin"]),actor);}finally{if(before===undefined)delete process.env.AGENCY_OPERATIONS_ENABLED;else process.env.AGENCY_OPERATIONS_ENABLED=before;}
});
test("configuration output contains names and presence only, validates auth and requires Redis for AI",{skip:"the admin Integration Settings page is replaced by the workspace Integrations page"},()=>{
 const {integrationConfiguration}=load("lib/integrations/configuration.ts",{"server-only":{}});
 const env={GITHUB_PAT:"private-do-not-emit",GEMINI_API_KEY:"private-ai-key",SESSION_SECRET:"short",APP_ORIGIN:"ftp://localhost",GITHUB_ALLOWED_IDS:"bob"};
 const out=integrationConfiguration(env);assert.doesNotMatch(JSON.stringify(out),/private-do-not-emit|private-ai-key/);
 assert.equal(out.find(x=>x.id==="auth").issues.length,3);
 const ai=out.find(x=>x.id==="ai");assert.equal(ai.configured,false);assert.ok(ai.variables.some(x=>x.name==="UPSTASH_REDIS_REST_TOKEN"));
});
test("announcements reject unsafe requests without provider calls and account for absent tickets",async()=>{
 let signed=true,calls=0,logged=0;const route=load("app/api/pinflix/announcements/route.ts",{"@/lib/auth":{getUser:async()=>signed?{}:null,getOrigin:()=>origin},"@/lib/pinflix/metrics":{store:()=>({smembers:async()=>["a","b","c"]})},"@/server/infra/api.server":{recordInfra:async()=>{logged++;}}});
 const original=globalThis.fetch;globalThis.fetch=async()=>{calls++;return Response.json({data:[{status:"ok"},{status:"error"}]});};
 try{signed=false;assert.equal((await route.POST(request())).status,401);signed=true;
 assert.equal((await route.POST(request({}, {origin:"https://evil.test"}))).status,403);
 assert.equal((await route.POST(request({}, {"content-type":"text/plain"}))).status,415);
 assert.equal((await route.POST(request({title:"valid",body:"Message",extra:true}))).status,400);
 assert.equal((await route.POST(request({body:"x".repeat(4100)}))).status,413);assert.equal(calls,0);
 const result=await route.POST(request({title:"New release",body:"A new title is available"}));assert.equal(result.status,200);assert.deepEqual(await result.json(),{sent:1,rejected:2,subscribed:3});assert.equal(calls,1);assert.equal(logged,1);
 }finally{globalThis.fetch=original;}
});
test("branch review changes preserve existing checks, restrictions and stricter approvals",async()=>{
 const calls=[];const before=process.env.CONTROL_PLANE_WRITES_ENABLED;process.env.CONTROL_PLANE_WRITES_ENABLED="true";
 const repos={get:async()=>({data:{default_branch:"main"}}),getBranchProtection:async()=>({data:{required_pull_request_reviews:{required_approving_review_count:4},required_status_checks:{strict:true,contexts:["security"]},restrictions:{users:["owner"]},enforce_admins:{enabled:true}}}),updatePullRequestReviewProtection:async data=>calls.push(["reviews",data]),updateBranchProtection:async()=>{throw new Error("must not replace existing protection");},setAdminBranchProtection:async()=>calls.push(["admins"])};
 const route=load("app/api/agency/projects/branch-protection/route.ts",{"next/server":next,"@/lib/auth":{getOrigin:()=>origin},"@/lib/agency/permissions":{requireActor:async()=>({uid:"admin",role:"admin"})},"@/lib/agency/firebase-admin":{agencyDb:()=>({doc:()=>({get:async()=>({data:()=>({githubRepo:(process.env.GITHUB_OWNER||"omarreact")+"/sample"})})})})},"@/lib/control-plane/github":{githubClient:()=>({repos})}});
 try{const response=await route.POST(request({tenantId:"pincode",projectId:"00000000-0000-4000-8000-000000000001",requiredApprovals:1}));assert.equal(response.status,200);assert.equal((await response.json()).requiredApprovals,4);assert.equal(calls.length,1);assert.deepEqual(calls[0][1],{owner:process.env.GITHUB_OWNER||"omarreact",repo:"sample",branch:"main",dismiss_stale_reviews:true,required_approving_review_count:4});}finally{if(before===undefined)delete process.env.CONTROL_PLANE_WRITES_ENABLED;else process.env.CONTROL_PLANE_WRITES_ENABLED=before;}
});
test("origin validation rejects credentials, paths and non-HTTP localhost protocols",{skip:"the workspace uses Better Auth and BETTER_AUTH_URL, not the admin lib/auth APP_ORIGIN parser"},()=>{
 const {getOrigin}=load("lib/auth.ts",{"next/headers":{},jose:{},"next/navigation":{}});const before=process.env.APP_ORIGIN;
 try{for(const value of ["ftp://localhost","https://user:pass@example.test","https://example.test/path","https://example.test?x=1"]){process.env.APP_ORIGIN=value;assert.throws(getOrigin);}process.env.APP_ORIGIN="http://localhost:3000";assert.equal(getOrigin(),"http://localhost:3000");}finally{if(before===undefined)delete process.env.APP_ORIGIN;else process.env.APP_ORIGIN=before;}
});
test("CSP permits exact Firebase, private storage and Cloudinary hosts",{skip:"the workspace CSP lives in the protected server/middleware/security-headers.ts"},async()=>{
 const config=load("next.config.ts").default;const headers=await config.headers();const csp=headers.flatMap(x=>x.headers).find(x=>x.key==="Content-Security-Policy").value;
 for(const host of ["identitytoolkit.googleapis.com","securetoken.googleapis.com","firestore.googleapis.com","api.cloudinary.com","res.cloudinary.com","storage.googleapis.com"])assert.ok(csp.includes("https://"+host));
 assert.ok(!csp.includes("https://*"));
});
test("task writes require existing project, active staff assignee and current revision",async()=>{
 const actor={uid:"manager",role:"project_manager"};let projectExists=false,memberActive=false,prior=null,writes=[];
 class AgencyError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
 const ref=path=>({path,id:path.split("/").at(-1),collection:name=>({doc:id=>ref(path+"/"+name+"/"+(id||"new"))})});
 const db={doc:ref,collection:name=>({doc:()=>ref(name+"/audit")}),runTransaction:async fn=>{const pending=[];await fn({get:async r=>r.path.includes("/tasks/")?{exists:!!prior,data:()=>prior}:r.path.includes("/members/")?{exists:true,data:()=>({active:memberActive,role:"developer"})}:{exists:projectExists},create:(...args)=>pending.push(args),update:(...args)=>pending.push(args)});writes.push(...pending);}};
 const policy=load("lib/agency/operations-schema.ts");
 const route=load("app/api/agency/projects/tasks/route.ts",{"next/server":next,"@/lib/agency/firebase-admin":{agencyDb:()=>db},"@/lib/agency/permissions":{getActor:async()=>actor,requireProjectAccess:async()=>{}},"@/lib/agency/operations-schema":policy,"@/lib/agency/operations-server":{AgencyError,auditRecord:()=>({audit:true}),projectMutationActor:async()=>actor,fail:e=>Response.json({error:e.message},{status:e.status||503})}});
 const ids={tenantId:"pincode",projectId:"00000000-0000-4000-8000-000000000001"};
 const create={...ids,action:"create",title:"Build preview",assignedTo:"developer"};
 assert.equal((await route.POST(request(create))).status,404);assert.equal(writes.length,0);
 projectExists=true;assert.equal((await route.POST(request(create))).status,409);assert.equal(writes.length,0);
 memberActive=true;assert.equal((await route.POST(request(create))).status,201);assert.equal(writes.length,3);writes=[];
 prior={status:"todo",assignedTo:"someone",revision:2};const update={...ids,action:"update",taskId:"task",status:"in_progress",revision:1};
 assert.equal((await route.POST(request(update))).status,409);actor.role="developer";
 assert.equal((await route.POST(request({...update,revision:2}))).status,403);assert.equal(writes.length,0);
 prior.assignedTo="manager";assert.equal((await route.POST(request({...update,revision:2}))).status,200);assert.equal(writes.length,2);
});
test("Figma rejects off-provider URLs and membership reads require administrator",async()=>{
 let role="designer",writes=0;const route=load("app/api/agency/projects/figma/route.ts",{"next/server":next,"@/lib/agency/firebase-admin":{agencyDb:()=>{writes++;throw new Error("must not write");}},"@/lib/agency/permissions":{getActor:async()=>({role}),requireProjectAccess:async()=>{}},"@/lib/agency/operations-server":{projectMutationActor:async()=>({role}),payload:req=>req.json(),json:(body,status=200)=>Response.json(body,{status}),fail:()=>Response.json({error:"Unavailable"},{status:503})}});
 const ids={tenantId:"pincode",projectId:"00000000-0000-4000-8000-000000000001",name:"Design"};
 for(const url of ["https://figma.com.evil.test/a","https://user:pass@figma.com/a","http://figma.com/a","https://figma.com:8443/a"])assert.equal((await route.POST(request({...ids,url}))).status,400);
 assert.equal(writes,0);
 const members=load("app/api/agency/projects/members/route.ts",{"@/lib/agency/permissions":{getActor:async()=>({role})},"@/lib/agency/firebase-admin":{agencyDb:()=>{throw new Error("must not read");}},"@/lib/agency/operations-server":{json:(body,status=200)=>Response.json(body,{status}),fail:()=>Response.json({error:"Unavailable"},{status:503})}});
 assert.equal((await members.GET(new Request(origin+"/?tenantId=pincode&projectId="+ids.projectId))).status,403);
});
test("repository creation refuses a token belonging to another owner before mutation",async()=>{
 class ControlPlaneError extends Error{constructor(status,code,message){super(message);this.status=status;this.code=code;}}
 let writes=0;class Octokit{users={getAuthenticated:async()=>({data:{login:"different-owner"}})};repos={createForAuthenticatedUser:async()=>{writes++;}};}
 const before=process.env.GITHUB_PAT;process.env.GITHUB_PAT="synthetic";
 try{const api=load("lib/control-plane/github.ts",{"server-only":{},"@octokit/rest":{Octokit},"./api":{ControlPlaneError},"./site-types":{}});await assert.rejects(()=>api.createRepository({name:"sample",private:true}),e=>e.status===403&&e.code==="github_owner");assert.equal(writes,0);}finally{if(before===undefined)delete process.env.GITHUB_PAT;else process.env.GITHUB_PAT=before;}
});
test("member revocation succeeds when a project has no chat rooms and records its audit atomically",async()=>{
 const before=process.env.AGENCY_ASSIGNMENTS_ENABLED;process.env.AGENCY_ASSIGNMENTS_ENABLED="true";const writes=[];
 const ref=path=>({path,collection:name=>({doc:id=>ref(path+"/"+name+"/"+(id||"new"))})});
 const db={doc:ref,collection:name=>({doc:id=>ref(name+"/"+(id||"audit"))}),runTransaction:async fn=>fn({get:async r=>({exists:!r.path.startsWith("rooms/")}),update:(r,value)=>writes.push([r.path,value]),create:(r,value)=>writes.push([r.path,value])})};
 const route=load("app/api/agency/unassign/route.ts",{"next/server":next,"firebase-admin/firestore":{FieldValue:{arrayRemove:()=>"remove"}},"@/lib/auth":{getOrigin:()=>origin},"@/lib/agency/permissions":{requireActor:async()=>({uid:"admin",role:"admin"})},"@/lib/agency/firebase-admin":{agencyDb:()=>db},"@/lib/agency/operations-server":{auditRecord:()=>({action:"project.member_revoked"}),fail:()=>Response.json({error:"Unavailable"},{status:503})}});
 try{const result=await route.POST(request({tenantId:"pincode",projectId:"00000000-0000-4000-8000-000000000001",uid:"developer"}));assert.equal(result.status,200);assert.equal(writes.length,2);assert.equal(writes[0][1].active,false);assert.equal(writes[1][1].action,"project.member_revoked");}finally{if(before===undefined)delete process.env.AGENCY_ASSIGNMENTS_ENABLED;else process.env.AGENCY_ASSIGNMENTS_ENABLED=before;}
});
