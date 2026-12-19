import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import LaunchForm from "@/components/infra/control-plane/LaunchForm";
import ProjectMonitor from "@/components/infra/control-plane/ProjectMonitor";
import InfrastructureActions from "@/components/infra/control-plane/InfrastructureActions";
import { useInfraFlags } from "@/components/infra/use-flags";

/** Project Control Plane, ported from the admin app's /control-plane page. */
export function InfraControlPlanePage() {
  const owner = useInfraFlags().data?.githubOwner || "omarreact";
  return <main className="min-w-0 rounded-2xl bg-[#101714] px-4 py-7 text-[#f8faf8] sm:px-8">
    <div className="mx-auto w-full min-w-0 max-w-7xl">
      <header className="mb-9 flex flex-wrap items-center justify-between gap-5 border-b border-[#2e6045] pb-8">
        <div className="flex min-w-0 items-center gap-3 sm:gap-4">
          <Link to="/infra" className="rounded-xl border border-[#39664b] p-3" aria-label="Return to Infrastructure overview"><ArrowLeft size={18}/></Link>
          <div><div className="text-xs font-bold uppercase tracking-[.2em] text-[#75e7bf]">Infrastructure</div>
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">Project Control Plane</h1></div>
        </div>
      </header>
      <p className="mb-8 max-w-3xl text-sm leading-7 text-[#a8bfaf]">Create a project from a vetted GitHub template, provision it in Vercel, and track domains and deployments. Provider secrets never leave the server. A launched site is linked to the workspace project that has its GitHub repository; projects are only added by hand.</p>
      <div className="grid items-start gap-7 lg:grid-cols-2"><LaunchForm owner={owner}/><ProjectMonitor/></div>
      <InfrastructureActions owner={owner}/>
      <footer className="mt-8 text-xs text-[#9ca7a1]">All changes require server-side authorization. New integrations are disabled until security and provider configuration are complete.</footer>
    </div>
  </main>;
}
