import { ArrowUpRight, BriefcaseBusiness, CheckCircle2, ClipboardCheck, FileStack, FolderKanban, ShieldCheck, Users } from "lucide-react";
import AgencyOperations from "@/components/infra/agency/AgencyOperations";
import ProjectWorkspace from "@/components/infra/agency/ProjectWorkspace";
import ProjectProvisioningModal from "@/components/infra/agency/ProjectProvisioningModal";
import SetupNotice from "@/components/infra/agency/SetupNotice";
import { useInfraFlags } from "@/components/infra/use-flags";

const modules = [
  {id:"crm",title:"CRM & Leads",desc:"Lead qualification, sales pipeline and conversion",phase:"Firestore-backed workflow",icon:BriefcaseBusiness},
  {id:"clients",title:"Client Management",desc:"Organizations, contacts and secure invitations",phase:"Firestore-backed workflow",icon:Users},
  {id:"projects",title:"Project Operations",desc:"Projects, milestones, assignments and tasks",phase:"Firestore-backed workflow",icon:FolderKanban},
  {id:"tasks",title:"Team Work Queue",desc:"Assigned work, deadlines and task updates",phase:"Assigned-project workflow",icon:ClipboardCheck},
  {id:"deliverables",title:"Deliverables & Approvals",desc:"Secure file versions and client review decisions",phase:"Signed storage + review",icon:FileStack},
  {id:"security",title:"Security & Governance",desc:"Access controls, client isolation and audit trails",phase:"RBAC & audit APIs",icon:ShieldCheck}
];

/**
 * Agency OS, ported from the admin app's /admin/agency-os and /admin pages (still on Firestore).
 * Only owners and Super Admins reach it here; the Firebase staff and client portals
 * (/manager, /dev, /designer, /client, /team-login, /invite) stay on the old admin app.
 */
export function InfraAgencyOsPage() {
  const flags = useInfraFlags().data;
  if (!flags) return null;
  const configured = flags.agencyConfigured;
  const operationsEnabled = configured && flags.agencyOperations;
  return <div className="min-w-0 rounded-2xl bg-[#f8faf8] text-[#101714]">
    <div className="mx-auto min-w-0 max-w-7xl p-4 sm:p-6 lg:p-10">
      <div className="mb-8 flex flex-wrap items-start justify-between gap-5"><div>
        <p className="mb-3 text-xs font-bold tracking-[.15em] text-[#32885d]">PINCODE IT / INFRASTRUCTURE</p>
        <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Agency OS</h1>
        <p className="mt-3 text-[#69766e]">Technology that moves business forward. A secure foundation for agency operations.</p></div>
        {configured && <ProjectProvisioningModal enabled={flags.agencyProvision} owner={flags.githubOwner}/>}
      </div>
      <div className="mb-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[["Agency workspace","Secured","Signed sessions and role-based access"],["Client portal","On the old admin app","Assigned-tenant project views"],["CRM & projects",operationsEnabled?"Enabled":"Setup gated","Firestore operations"],["Audit & approvals",operationsEnabled?"Enabled":"Setup gated","Version-specific decisions"]].map(s=><div key={s[0]} className="rounded-2xl border border-[#e5ebe6] bg-white p-6 shadow-sm"><p className="text-sm text-[#68766e]">{s[0]}</p><strong className="mt-4 block text-2xl">{s[1]}</strong><p className="mt-3 text-xs text-[#32885d]">{s[2]}</p></div>)}</div>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-[#101714] p-5 text-white sm:p-7 lg:p-9"><div><p className="mb-3 text-xs tracking-widest text-[#a3d6b5]">THE CORE BUSINESS JOURNEY</p><h2 className="text-2xl font-bold">From lead to approved delivery.</h2><p className="mt-3 text-sm text-[#afc4b5]">Lead → Client → Project → Invite → Deliverable → Approval</p></div><span className="rounded-full border border-[#4a775c] px-4 py-2 text-xs text-[#b7e8c6]">Production activation requires Firebase configuration</span></div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3"><h2 className="text-xl font-bold">Agency management modules</h2><span className="text-xs text-[#69766e]">Functional modules are configuration-gated; no simulated data</span></div>
      <div className="grid min-w-0 gap-4 md:grid-cols-2 xl:grid-cols-3">{modules.map(m=><section id={m.id} key={m.id} className="scroll-mt-6 rounded-2xl border border-[#e5ebe6] bg-white p-6 shadow-sm"><div className="mb-5 flex items-start justify-between"><div className="grid h-12 w-12 place-items-center rounded-xl bg-[#e6f7ee] text-[#32885d]"><m.icon size={23}/></div><span className="rounded-full bg-[#e6f7ee] px-2 py-1 text-[10px] text-[#32885d]">{m.phase}</span></div><h3 className="text-lg font-bold">{m.title}</h3><p className="mt-2 text-sm text-[#69766e]">{m.desc}</p></section>)}</div>
      {!configured || !flags.agencyProvision ? <div className="mt-8"><SetupNotice firebaseServer={configured} firebaseClient={configured} writesEnabled={flags.agencyProvision}/></div> : null}
      <div className="mb-12 mt-10"><AgencyOperations role="admin" writesEnabled={operationsEnabled}/></div>
      <section id="project-workspace" className="min-w-0 scroll-mt-24 rounded-2xl bg-[#101714] p-4 text-white sm:p-6 lg:p-8">
        <div className="mb-3"><p className="text-xs font-bold uppercase tracking-[.16em] text-[#75e7bf]">Project execution</p>
          <h2 className="mt-2 text-2xl font-bold">Tasks, client deliverables and project collaboration</h2>
          <p className="mt-2 text-sm text-[#a8bfaf]">Choose an active client organization and project to manage real work.</p></div>
        {configured ? <ProjectWorkspace role="admin"/> : <p className="text-sm text-amber-200">Connect Firebase to load projects.</p>}
      </section>
      <div id="audit" className="mt-8 flex gap-4 rounded-2xl border border-[#e5ebe6] bg-white p-4 sm:p-6">
        <CheckCircle2 className="shrink-0 text-[#32885d]"/><div>
          <h3 className="font-semibold">Control-plane tools remain separate</h3>
          <p className="mt-2 text-sm text-[#69766e]">Hosting inventory, project provisioning and privileged external provider actions retain their dedicated authorization gates. Audit records for agency changes appear in the Operations Audit tab.</p>
          <a href="https://admin.pincodeit.com/admin/agency-os" className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-[#32885d]">Staff and client portals (old admin app) <ArrowUpRight size={15}/></a>
        </div>
      </div>
    </div>
  </div>;
}
