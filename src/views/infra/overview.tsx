import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { ArrowRight, ArrowUpRight, ChartNoAxesCombined, ImageIcon, Layers, Plus, ShieldCheck, Workflow, LockKeyhole } from "lucide-react";
import FeaturedProjects from "@/components/infra/dashboard/FeaturedProjects";
import LiveMonitoring from "@/components/infra/dashboard/LiveMonitoring";
import ManagedSites from "@/components/infra/control-plane/ManagedSites";
import RepositoryExplorer from "@/components/infra/github/RepositoryExplorer";
import { boot } from "@/server/fns";

/** Infrastructure overview: the admin Control Center home page, inside the workspace shell. */
export function InfraOverviewPage() {
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const name = session.data?.member?.name?.split(" ")[0] || "there";
  const tools = [
    { href: "/infra/media", icon: ImageIcon, title: "Media library", text: "Manage your images & videos", color: "mint" },
    { href: "/infra/vercel", icon: Workflow, title: "Deployments", text: "Your projects, from build to live", color: "blue" },
    { href: "/infra/pinflix", icon: ChartNoAxesCombined, title: "PinFlix analytics", text: "Explore your streaming insights", color: "purple" },
  ];
  return <div className="overview-shell">
    <div className="content overview-content">
      <div className="headingRow"><div><div className="eyebrow">INFRASTRUCTURE OVERVIEW</div><h1>Good to see you, <span>{name}.</span></h1><p>Big ideas. Connected projects. Everything in one place.</p></div><a href="/infra/control-plane" className="dashboard-primary"><Plus size={17}/> Create website</a></div>
      <section className="workspace-banner" aria-label="Workspace introduction"><div><span className="banner-label"><span/> YOUR WORK, CONNECTED</span><h2>One workspace.<br/>Endless possibilities.</h2><p>From your first commit to your next launch.<br/>Keep your projects moving, together.</p><a href="/infra/agency-os">Explore Agency OS <ArrowRight size={17}/></a></div><div className="workspace-art" aria-hidden="true"><div className="art-orbit orbit-one"/><div className="art-orbit orbit-two"/><div className="art-dot dot-one"/><div className="art-dot dot-two"/><div className="art-node node-code">&lt;/&gt;</div><div className="art-node node-layers"><Layers size={24}/></div><div className="art-node node-globe"><Workflow size={23}/></div><div className="art-core"><img src="/brand/pincode-mark.svg" width="54" height="54" alt=""/></div><span className="art-caption">IDEA → BUILD → LAUNCH</span></div></section>
      <section className="stats" aria-label="Workspace summary"><div className="stat"><div className="statLabel"><Layers size={17}/> Featured projects<ArrowUpRight size={15}/></div><strong>04 <small>applications</small></strong><span>Ready to open from your workspace</span></div><div className="stat"><div className="statLabel"><ShieldCheck size={17}/> Access control</div><strong>Protected <i/></strong><span>Owner and Super Admin access, checked on the server</span></div><LiveMonitoring/></section>
      <FeaturedProjects/>
      <section className="quick-tools" aria-labelledby="quick-tools-title"><div className="sectionTitle"><div><h2 id="quick-tools-title">A little less switching.</h2><p>Your everyday tools, right where you need them.</p></div></div><div className="quick-tool-grid">{tools.map(tool => <Link key={tool.href} to={tool.href as never} className="quick-tool"><span className={`tool-icon ${tool.color}`}><tool.icon size={21}/></span><div><strong>{tool.title}</strong><p>{tool.text}</p></div><ArrowUpRight size={17}/></Link>)}</div></section>
      <ManagedSites/>
      <div className="overview-repositories"><RepositoryExplorer mode="embedded"/></div>
      <div className="notice"><ShieldCheck size={20}/><div><strong>Your workspace, protected.</strong><p>One secure entry point for your projects. Each connected application keeps its own permissions.</p></div><LockKeyhole size={18}/></div>
    </div>
  </div>;
}
