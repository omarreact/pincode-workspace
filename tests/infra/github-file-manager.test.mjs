import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {MAX_TEXT_BYTES,validRepository,validRef,validPath,restrictedFile,
  managedWriteBranch,newAdminBranch,textFromBase64} from "../../src/server/infra/github/file-paths.ts";
import {file} from "./paths.mjs";
test("repository scope accepts only safe, owner-managed names",()=>{
  for(const name of ["PinFlix","Admin_Pincode_Projects","shohoz-jomir-hishab","my.repo"]){
    assert.equal(validRepository(name),true,name);
  }
  for(const name of ["../hello","owner/repo","..",".","name?token=secret",""]){
    assert.equal(validRepository(name),false,name);
  }
});
test("file paths reject traversal, absolute paths, slash tricks and control bytes",()=>{
  for(const name of ["README.md",".env.example","src/app/route.ts","public/folder with spaces/photo.png"]){
    assert.equal(validPath(name,false),true,name);
  }
  for(const name of ["../.env","src/../.env","/etc/passwd","src//foo","src/","src\\escape","hello\nattack",".git/config"]){
    assert.equal(validPath(name,false),false,name);
  }
});
test("protected configuration is not editable",()=>{
  for(const name of [".env",".env.production",".env.local","src/certificate.pem",
    "keys/id_rsa",".github/workflows/release.yml"]){
    assert.equal(restrictedFile(name),true,name);
  }
  assert.equal(restrictedFile(".env.example"),false);
  assert.equal(restrictedFile("src/app/page.tsx"),false);
});
test("write branches cannot target default or malformed refs",()=>{
  assert.equal(managedWriteBranch("main"),false);
  assert.equal(managedWriteBranch("master"),false);
  assert.equal(managedWriteBranch("feature/unsafe"),false);
  assert.equal(managedWriteBranch("admin/feature"),true);
  assert.equal(managedWriteBranch("admin/../main"),false);
  assert.equal(validRef("refs//heads"),false);
  assert.equal(newAdminBranch("mobile-navigation"),"admin/mobile-navigation");
  assert.throws(()=>newAdminBranch("../main"));
});
test("limit text editor payloads before decoding",()=>{
  assert.equal(textFromBase64("SGVsbG8="),"SGVsbG8=");
  assert.equal(textFromBase64("@@!"),null);
  assert.equal(textFromBase64("A".repeat(MAX_TEXT_BYTES*2)),null);
});
test("server routes require admin permission, guard branches and keep Vercel secrets unreadable",()=>{
  const list=file("app/api/github/files/route.ts");
  const write=file("app/api/github/files/write/route.ts");
  const service=file("lib/github/file-manager.ts");
  const manager=file("components/github/GitHubFileBrowser.tsx");
  const vercel=file("components/control-plane/VercelProjectConsole.tsx");
  // Navigation is now the workspace shell; the admin pages are under /infra.
  const nav=file("src/components/shell.tsx");
  const env=file(".env.example");
  const api=file("app/api/vercel/manage-env/route.ts");
  assert.match(list,/read\(request/);
  assert.match(write,/getUser\(\)/);
  assert.match(write,/getOrigin\(\)/);
  assert.match(write,/GITHUB_FILE_WRITES_ENABLED/);
  assert.match(service,/managedWriteBranch\(input.branch\)/);
  assert.match(service,/expectedSha/);
  assert.match(service,/result.data.commit.sha/);
  assert.ok(file("src/views/infra/repositories.tsx").includes('to="/infra/repositories"'));
  assert.ok(vercel.includes("/api/infra/vercel/projects"));
  assert.ok(vercel.includes("/api/infra/vercel/deployment-events"));
  assert.ok(vercel.includes("/api/infra/vercel/manage-env"));
  assert.ok(api.includes("return { envs:"));
  assert.ok(env.includes("GITHUB_FILE_WRITES_ENABLED=false"));
  assert.ok(nav.includes('to: "/infra/vercel"'));
});
