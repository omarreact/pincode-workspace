import { useState } from "react";
import { useAdminAction } from "@/components/infra/hooks/useAdminAction";
const field="mt-2 block w-full rounded-xl border border-[#39664b] bg-[#101714] p-3 text-sm text-white";
export default function InfrastructureActions({ owner }: { owner: string }) {
  const { busy, error, message, run } = useAdminAction();
  const [repoName,setRepoName]=useState("");
  const [description,setDescription]=useState("");
  const [privateRepo,setPrivateRepo]=useState(true);
  const [projectName,setProjectName]=useState("");
  const [repository,setRepository]=useState("");
  const [framework,setFramework]=useState("nextjs");
  return <section className="mt-7 space-y-5 rounded-2xl border border-[#39664b] bg-[#16291f] p-5 text-white">
    <h2 className="text-xl font-bold">Connect existing work</h2>
    <p className="text-sm text-[#a8bfaf]">Create a repository independently, or connect an existing repository to a new Vercel project.</p>
    {error&&<p role="alert" className="text-sm text-red-200">{error}</p>}
    {message&&<p role="status" className="text-sm text-emerald-200">{message}</p>}
    <div className="grid gap-6 md:grid-cols-2">
      <form className="space-y-3" onSubmit={event=>{event.preventDefault();void run("/api/infra/github/create-repo",{name:repoName,description,private:privateRepo},"Repository created. Refresh the repository directory to open it.",()=>{setRepoName("");setDescription("");});}}>
        <h3 className="font-semibold">Create GitHub repository</h3>
        <label className="block text-xs">Repository name<input className={field} required minLength={2} maxLength={80} pattern="[A-Za-z0-9][A-Za-z0-9._-]*" value={repoName} onChange={event=>setRepoName(event.target.value)}/></label>
        <label className="block text-xs">Description<input className={field} maxLength={300} value={description} onChange={event=>setDescription(event.target.value)}/></label>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={privateRepo} onChange={event=>setPrivateRepo(event.target.checked)}/>Private repository</label>
        <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-[#00b980] px-4 py-3 text-sm font-bold text-[#0d4033] disabled:opacity-40">Create repository</button>
      </form>
      <form className="space-y-3" onSubmit={event=>{event.preventDefault();void run("/api/infra/vercel/create-project",{name:projectName,repository,framework},"Vercel project created. Open Vercel Manager to check its GitHub link and deployments.",()=>{setProjectName("");setRepository("");});}}>
        <h3 className="font-semibold">Connect repository to Vercel</h3>
        <label className="block text-xs">Project name<input className={field} required minLength={2} maxLength={80} value={projectName} onChange={event=>setProjectName(event.target.value)}/></label>
        <label className="block text-xs">GitHub owner/repository<input className={field} required placeholder={`${owner}/my-project`} pattern="[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+" value={repository} onChange={event=>setRepository(event.target.value)}/></label>
        <label className="block text-xs">Framework<select className={field} value={framework} onChange={event=>setFramework(event.target.value)}><option value="nextjs">Next.js</option><option value="vite">Vite / React</option><option value="other">Other</option></select></label>
        <button type="submit" disabled={busy} className="min-h-11 rounded-xl bg-[#00b980] px-4 py-3 text-sm font-bold text-[#0d4033] disabled:opacity-40">Connect to Vercel</button>
      </form>
    </div>
    <a href="/infra/settings" className="inline-block text-sm text-[#75e7bf] underline">Check integration configuration</a>
  </section>;
}
