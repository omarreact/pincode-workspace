import {Buffer} from "node:buffer";
import {Octokit} from "@octokit/rest";
import {ControlPlaneError} from "@/server/infra/control-plane/api";
import {githubClient} from "@/server/infra/control-plane/github";
import {MAX_TEXT_BYTES,MAX_DIRECTORY_ITEMS,validRepository,validRef,
  validPath,restrictedFile,managedWriteBranch,newAdminBranch,textFromBase64
} from "./file-paths";

function repoScope(repo:string){
  const owner=process.env.GITHUB_OWNER||"omarreact";
  if(!validRepository(repo)||!/^[A-Za-z0-9-]{1,39}$/.test(owner))
    throw new ControlPlaneError(400,"repository","Invalid repository name or owner");
  return {owner,repo};
}
function providerFailure(error:unknown):never{
  if(error instanceof ControlPlaneError)throw error;
  const status=error&&typeof error==="object"&&"status" in error?
    Number(error.status):502;
  if(status===404)throw new ControlPlaneError(404,"not_found","File, branch or repository not found");
  if(status===409||status===422)
    throw new ControlPlaneError(409,"conflict","Repository changed or GitHub rejected the operation; refresh and retry");
  if(status===403||status===401)
    throw new ControlPlaneError(403,"github_scope","GitHub credential lacks repository permission, or API rate limit reached");
  throw new ControlPlaneError(502,"github_unavailable","GitHub request failed");
}
async function repoDetails(repo:string,requiresWrite=false){
  const scoped=repoScope(repo);
  // GitHub allows public repository browsing without a token. Private repos
  // and all mutations still require an appropriately scoped server credential.
  const token=process.env.GITHUB_PAT?.trim();
  const client=requiresWrite?githubClient():new Octokit({
    ...(token?{auth:token}:{}),
    request:{timeout:15000}
  });
  try{
    const details=await client.repos.get(scoped);
    const actual=details.data.owner.login;
    if(actual.toLowerCase()!==scoped.owner.toLowerCase())
      throw new ControlPlaneError(403,"repo_owner","Repository is outside your approved owner scope");
    return {scoped,client,
      defaultBranch:details.data.default_branch,
      archived:details.data.archived===true,
      permissions:details.data.permissions||null};
  }catch(e){providerFailure(e);}
}
function validateQueryPath(path:string){
  if(!validPath(path))throw new ControlPlaneError(400,"path","Invalid repository path");
}
function validateBranch(ref:string){
  if(!validRef(ref))throw new ControlPlaneError(400,"branch","Invalid Git branch");
}
export async function getBranches(repo:string){
  const {scoped,client,defaultBranch,archived}=await repoDetails(repo);
  try{
    const result=await client.repos.listBranches({...scoped,per_page:100});
    return {repository:scoped.owner+"/"+repo,defaultBranch,archived,
      branches:result.data.map(b=>({name:b.name,protected:b.protected})),
      capped:result.data.length>=100};
  }catch(e){providerFailure(e);}
}
export async function browseRepository(repo:string,ref:string,path:string){
  validateQueryPath(path);
  const {scoped,client,defaultBranch,archived}=await repoDetails(repo);
  const branch=ref||defaultBranch;
  validateBranch(branch);
  try{
    const result=await client.repos.getContent({...scoped,path,ref:branch});
    const payload=result.data;
    if(Array.isArray(payload)){
      const entries=payload.slice(0,MAX_DIRECTORY_ITEMS).map(v=>({
        name:v.name,path:v.path,type:v.type,sha:v.sha,size:v.size??null,
      }));
      return {type:"directory",repository:scoped.owner+"/"+repo,
        branch,defaultBranch,archived,path,entries,capped:payload.length>=MAX_DIRECTORY_ITEMS};
    }
    if(payload.type!=="file")
      return {type:"unsupported",repository:scoped.owner+"/"+repo,branch,
        defaultBranch,archived,path,entryType:payload.type};
    const size=payload.size||0,blocked=restrictedFile(path);
    let content:string|null=null;
    let encoding="binary_or_large";
    if(!blocked && size<=MAX_TEXT_BYTES && payload.encoding==="base64" &&
      typeof payload.content==="string"){
      const encoded=textFromBase64(payload.content);
      if(encoded!==null){
        const bytes=Buffer.from(encoded,"base64");
        if(bytes.length<=MAX_TEXT_BYTES&&!bytes.includes(0)){
          try{content=new TextDecoder("utf-8",{fatal:true}).decode(bytes);encoding="utf-8";}
          catch{encoding="binary";}
        }
      }
    }
    return {type:"file",repository:scoped.owner+"/"+repo,
      branch,defaultBranch,archived,path,name:payload.name,sha:payload.sha,
      size,encoding,content,restricted:blocked,editable:!blocked&&!archived&&content!==null};
  }catch(e){providerFailure(e);}
}
export async function createManagedBranch(repo:string,slug:string){
  const {scoped,client,defaultBranch,archived}=await repoDetails(repo,true);
  if(archived)throw new ControlPlaneError(409,"archived","Archived repositories are read-only");
  let next:string;
  try{next=newAdminBranch(slug);}catch{
    throw new ControlPlaneError(400,"branch","Choose a lowercase branch name with 3–46 characters");
  }
  try{
    const base=await client.git.getRef({...scoped,ref:"heads/"+defaultBranch});
    await client.git.createRef({...scoped,ref:"refs/heads/"+next,sha:base.data.object.sha});
    return {ok:true,branch:next,base:defaultBranch};
  }catch(e){providerFailure(e);}
}
export async function saveTextFile(input:{
  repo:string;branch:string;path:string;content:string;
  message:string;expectedSha?:string;create:boolean;
},actor:string){
  const {scoped,client,defaultBranch,archived}=await repoDetails(input.repo,true);
  if(!managedWriteBranch(input.branch)||input.branch===defaultBranch)
    throw new ControlPlaneError(403,"protected_branch","File edits are limited to admin/* review branches");
  validateQueryPath(input.path);
  if(!input.path||restrictedFile(input.path))
    throw new ControlPlaneError(403,"file_policy","Sensitive files and GitHub workflows cannot be edited here");
  if(archived)throw new ControlPlaneError(409,"archived","Archived repositories are read-only");
  const bytes=Buffer.from(input.content,"utf8");
  if(bytes.length>MAX_TEXT_BYTES)
    throw new ControlPlaneError(413,"file_size","Editor supports UTF-8 text files up to 350 KB");
  if(input.create&&input.expectedSha)
    throw new ControlPlaneError(400,"sha","New files must not include an existing SHA");
  if(!input.create&&!/^[a-f0-9]{40}$/.test(input.expectedSha||""))
    throw new ControlPlaneError(409,"revision","Refresh file before editing to prevent overwriting newer changes");
  if(input.message.trim().length<5)
    throw new ControlPlaneError(400,"commit_message","Enter a descriptive commit message");
  try{
    // The Contents API validates the file's current SHA; stale updates fail
    // instead of overwriting someone else's changes.
    const result=await client.repos.createOrUpdateFileContents({
      ...scoped,path:input.path,branch:input.branch,
      content:bytes.toString("base64"),
      message:input.message.trim().slice(0,180),
      ...(!input.create?{sha:input.expectedSha!}:{}),
      committer:undefined,author:undefined,
    });
    return {ok:true,sha:result.data.content?.sha||null,commit:result.data.commit.sha,
      branch:input.branch,path:input.path,actor};
  }catch(e){providerFailure(e);}
}
