/** Strict, repo-owner-scoped path/branch guards for the GitHub file manager. */
export const MAX_TEXT_BYTES=350_000;
export const MAX_DIRECTORY_ITEMS=1000;
export function validRepository(value:string):boolean{
  return /^[a-zA-Z0-9_.-]{1,100}$/.test(value) && value!=="." && value!=="..";
}
export function validRef(value:string):boolean{
  return value.length>0&&value.length<=150 &&
    /^[A-Za-z0-9][A-Za-z0-9._/-]*$/.test(value) &&
    !value.includes("..") && !value.includes("//") &&
    !value.endsWith("/") && !value.endsWith(".lock") &&
    !value.split("/").some(s=>s==="."||s===""||s.startsWith("."));
}
export function validPath(value:string,allowEmpty=true):boolean{
  if(value===""&&allowEmpty)return true;
  if(!value||value.length>650||value.startsWith("/")||value.endsWith("/")||
  // eslint-disable-next-line no-control-regex -- deliberately rejects control characters in repository paths
     value.includes("\\")||value.includes("//")||/[\x00-\x1f\x7f]/.test(value))return false;
  return value.split("/").every(s=>s.length>0&&s.length<=180&&s!=="."&&s!==".."&&s!==".git");
}
export function restrictedFile(value:string):boolean{
  const lower=value.toLowerCase(),last=lower.split("/").at(-1)||"";
  if(lower.startsWith(".github/workflows/")||last===".gitmodules")return true;
  if(last===".env"||/^\.env\.(?!example$|sample$|template$)/.test(last))return true;
  return /(?:\.pem|\.key|\.p12|\.pfx|\.jks|\.keystore|id_rsa|id_ed25519)$/.test(last);
}
export function managedWriteBranch(value:string):boolean{
  return validRef(value)&&value.startsWith("admin/")&&value.length>6;
}
export function newAdminBranch(slug:string):string{
  if(!/^[a-z0-9][a-z0-9-]{2,45}$/.test(slug)||
     slug.endsWith("-"))throw new Error("Use a 3–46 character lowercase branch name");
  return "admin/"+slug;
}
export function textFromBase64(encoded:string):string|null{
  // Decoded separately on the Node server; this policy simply rejects
  // malformed or unexpectedly long encodings before allocation.
  if(encoded.length>Math.ceil(MAX_TEXT_BYTES/3)*4+16||!/^[-A-Za-z0-9+/\s=]*$/.test(encoded))
    return null;
  return encoded.replace(/\s/g,"");
}
