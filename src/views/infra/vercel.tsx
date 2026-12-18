import { Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import VercelProjectConsole from "@/components/infra/control-plane/VercelProjectConsole";
import { useInfraFlags } from "@/components/infra/use-flags";

/** Vercel Manager, ported from the admin app's /vercel page. */
export function InfraVercelPage() {
  const flags = useInfraFlags();
  return <main className="min-w-0 rounded-2xl bg-[#101714] px-4 py-7 text-[#eff8f1] sm:px-8">
    <div className="mx-auto max-w-[1450px]">
      <header className="mb-7 flex flex-wrap justify-between gap-3 border-b border-[#2e6045] pb-6">
        <div><Link to={"/infra/control-plane" as never} className="inline-flex items-center gap-2 text-sm text-[#75e7bf]">
          <ArrowLeft size={16}/> Control Plane</Link>
          <h1 className="mt-3 text-2xl font-extrabold sm:text-4xl">Vercel Manager</h1>
          <p className="mt-2 text-sm text-[#b4d1be]">Review deployments, DNS, logs and protected environment settings without leaving PINCODE IT.</p>
        </div>
      </header>
      {flags.data && !flags.data.vercelConfigured &&
        <p role="status" className="mb-5 rounded-xl border border-amber-400/30 bg-amber-900/20 p-4 text-sm text-amber-100">
          Add VERCEL_TOKEN and VERCEL_TEAM_ID (Vercel environment variables, or Administration → Integrations) to enable private project inspection.
        </p>}
      <VercelProjectConsole/>
    </div>
  </main>;
}
