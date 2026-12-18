// Ported from the admin app (tests/cpanel-advanced.test.mjs); paths mapped by ./paths.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";
import { allowedRoots, safeSitePath, validDatabase } from "../../src/server/infra/cpanel/policy.ts";
import { file, teamPath } from "./paths.mjs";
test("cPanel write routes require administrator session and same-origin requests", () => {
 for(const name of ["advanced", "upload"]){
  const code=file("app/api/cpanel/"+name+"/route.ts");
  assert.match(code,/getUser/);assert.match(code,/getOrigin/);assert.match(code,/cross-site/);
 }
 for(const name of ["inventory","files","file-content","audit"]) assert.match(file("app/api/cpanel/"+name+"/route.ts"),/read\(request/);
});
test("credential and provider secrets are never sent to browser", () => {
 const ui=file("components/cpanel/AdvancedCpanelTools.tsx");
 const core=file("lib/cpanel/service.ts");
 const advanced=file("lib/cpanel/advanced.ts");
 assert.doesNotMatch(ui,/CPANEL_API_TOKEN|Authorization: cpanel|NEXT_PUBLIC_CPANEL/);
 assert.match(core,/CPANEL_API_TOKEN/);assert.match(core,/redactInventory/);
 assert.match(core,/auditStore/);assert.match(advanced,/safeSitePath/);
 assert.match(advanced,/blocked = new Set/);
 assert.doesNotMatch(file(".env.example"),/QTOHVE2CBCCL1SN62CSH3KMS3P9HEERL/);
});
test("No unrestricted UAPI proxy is exposed",()=>{
 const core=file("lib/cpanel/service.ts");
 assert.match(core,/const operations = \{/);
 for(const code of ["save_file_content","create_user","add_ftp","add_pop"]) assert.ok(core.includes(code));
});
test("Website root restrictions and database prefix checks",()=>{
 const roots=allowedRoots("public_html,holy-international.com");
 assert.equal(safeSitePath("public_html/index.html",roots),"public_html/index.html");
 for(const bad of [".ssh/id_rsa","../etc/passwd","public_html/../../.ssh","public_html/%2e%2e","/home/akogsfas/.ssh","public_html\\tmp"]){
  assert.equal(safeSitePath(bad,roots),null,bad);
 }
 assert.equal(validDatabase("akogsfas_wp98","akogsfas"),true);
 assert.equal(validDatabase("mysql","akogsfas"),false);
 for(const name of ["advanced","file-content","upload","audit"])
  assert.ok(existsSync(new URL("../../"+teamPath("app/api/cpanel/"+name+"/route.ts"),import.meta.url)));
});
