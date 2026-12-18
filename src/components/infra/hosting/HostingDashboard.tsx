import {useCallback,useState} from "react";
import {
  ArrowLeft,ArrowUpRight,Cloud,ExternalLink,FolderGit2,ImageIcon,
  GitBranch,Globe2,Network,RefreshCw,Search,ShieldCheck,Server,
  type LucideIcon,
} from "lucide-react";
import type {DnsInspection} from "@/server/infra/hosting/dns";

const domains=[
  "pincodeit.com","admin.pincodeit.com","landbd.pincodeit.com","pinflix.pincodeit.com",
] as const;

const destinations:{
  name:string;category:string;description:string;href:string;icon:LucideIcon;external?:boolean
}[]=[
  {name:"cPanel · Hosting Console",category:"Shared hosting · UAPI",
    description:"View domains, website directories, database users, FTP and email accounts. Database changes require separate permission gates and a durable audit trail.",
    href:"/infra/hosting/cpanel",icon:Server},
  {name:"GitHub · Code & files",category:"Repository control · cPanel replacement",
    description:"Manage application source files, branches, commits and GitHub Actions from the protected repository directory.",
    href:"/infra/repositories",icon:FolderGit2},
  {name:"Vercel Manager",category:"Vercel project console",
    description:"Browse projects, deployments, logs and environment-variable names inside the authenticated admin portal.",
    href:"/infra/vercel",icon:Cloud},
  {name:"Project control plane",category:"Vercel deployment automation",
    description:"Manage supported project operations using the existing permission-gated GitHub and Vercel APIs.",
    href:"/infra/control-plane",icon:GitBranch},
  {name:"Vercel · Application server",category:"Production hosting",
    description:"Host Next.js websites and APIs, connect domains, deploy GitHub commits and manage private environment variables.",
    href:"https://vercel.com/dashboard",icon:Cloud,external:true},
  {name:"Cloudinary · Media library",category:"Images and videos",
    description:"Upload, browse and copy CDN links for PINCODE IT images and videos using signed Cloudinary uploads.",
    href:"/infra/media",icon:ImageIcon},
  {name:"Cloudflare · Optional",category:"DNS, security and data",
    description:"Use Cloudflare only when your project needs DNS, WAF, Workers, D1 or private object storage.",
    href:"https://dash.cloudflare.com/",icon:Globe2,external:true},
];

const surface="rounded-2xl border border-[#2d513c] bg-[#14241c] shadow-[0_16px_48px_rgba(0,0,0,0.14)]";
const button="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-[#3c6350] bg-[#173326] px-4 py-2.5 text-sm font-semibold text-[#e7f5ed] transition hover:border-[#00b980] hover:bg-[#1a3729] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00b980] disabled:opacity-50";

export default function HostingDashboard({login}:{login:string}){
  const [domain,setDomain]=useState<(typeof domains)[number]>("pincodeit.com");
  const [dns,setDns]=useState<DnsInspection|null>(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("");

  const inspect=useCallback(async (target:(typeof domains)[number])=>{
    setLoading(true);setError("");setDns(null);
    try{
      const response=await fetch("/api/infra/hosting/dns?"+new URLSearchParams({domain:target}),{
        cache:"no-store",credentials:"same-origin",
      });
      const data=await response.json() as DnsInspection & {error?:string};
      if(!response.ok)throw new Error(data.error||"DNS inspection unavailable");
      setDns(data);
    }catch(e){setError(e instanceof Error?e.message:"DNS inspection unavailable");}
    finally{setLoading(false);}
  },[]);

  const visible=destinations.filter(item=>
    (item.name+" "+item.category+" "+item.description).toLowerCase().includes(filter.trim().toLowerCase()));

  return <>
    <main className="min-w-0 rounded-2xl bg-[#101714] text-[#edf8f2]">
      <div className="mx-auto w-full min-w-0 max-w-7xl px-4 pb-20 pt-6 sm:px-7 lg:px-10">
        <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#2d513c] pb-6">
          <a href="/infra" className="inline-flex items-center gap-3 text-sm font-semibold text-white hover:text-[#75e7bf]">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#00b980] text-[#0d4033]"><ArrowLeft size={19}/></span>
            <span className="font-extrabold">PINCODE <span className="text-[#75e7bf]">IT</span>
              <span className="ml-3 border-l border-[#52665f] pl-3 font-normal text-[#a3b7ad]">Infrastructure</span></span>
          </a>
          <span className="inline-flex items-center gap-2 rounded-full border border-[#335b45] px-3 py-2 text-xs text-[#bedcc8]">
            <ShieldCheck size={15}/> {login}
          </span>
        </header>

        <section className="py-8">
          <p className="text-xs font-bold uppercase tracking-[.18em] text-[#75e7bf]">
            Infrastructure / cPanel / Vercel / GitHub / Cloudinary
          </p>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Hosting & Deployments
          </h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#a0b4ad]">
            Manage separate hosting environments from one dashboard: cPanel for shared-hosted websites, Vercel for Next.js deployments, GitHub for source code and Cloudinary for public media.
          </p>
        </section>

        <section className={surface+" p-4 sm:p-6"} aria-labelledby="cloud-tools-title">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div><h2 id="cloud-tools-title" className="text-xl font-bold">Cloud infrastructure</h2>
              <p className="mt-2 text-sm text-[#91aa9d]">Each provider has its own permissions and operational boundary.</p></div>
            <label className="w-full max-w-sm text-xs text-[#9fbaaa]">
              Filter tools
              <span className="relative mt-2 block">
                <Search size={17} className="absolute left-3 top-3 text-[#9fbaaa]"/>
                <input type="search" value={filter} onChange={e=>setFilter(e.target.value)}
                  placeholder="Search provider tools" className="w-full rounded-xl border border-[#365a49] bg-[#0d1b15] py-2.5 pl-10 pr-3 text-base text-white outline-none focus:border-[#00b980]"/>
              </span>
            </label>
          </div>
          <div className="mt-6 grid min-w-0 gap-4 sm:grid-cols-2">
            {visible.map(item=><a key={item.name} href={item.href}
              target={item.external?"_blank":undefined} rel={item.external?"noopener noreferrer":undefined}
              className="group flex min-w-0 flex-col rounded-xl border border-[#315743] bg-[#101d17] p-5 transition hover:border-[#00b980] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00b980]">
              <div className="flex items-center justify-between gap-3">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#194a34] text-[#75e7bf]"><item.icon size={23}/></span>
                {item.external?<ExternalLink size={17} className="text-[#9fb4a9]"/>:<ArrowUpRight size={17} className="text-[#9fb4a9]"/>}
              </div>
              <p className="mt-4 text-xs uppercase tracking-wide text-[#75e7bf]">{item.category}</p>
              <h3 className="mt-1 text-lg font-bold">{item.name}</h3>
              <p className="mt-2 text-sm leading-6 text-[#a6bdaf]">{item.description}</p>
            </a>)}
          </div>
          {!visible.length&&<p role="status" className="mt-5 rounded-xl border border-dashed border-[#365a49] p-6 text-sm text-[#a6bdaf]">No matching tools found.</p>}
        </section>

        <section className={surface+" mt-6 p-4 sm:p-6"} aria-labelledby="dns-title">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <span className="flex items-center gap-2 text-[#75e7bf]"><Network size={21}/> Public DNS diagnostics</span>
              <h2 id="dns-title" className="mt-2 text-xl font-bold">Domain record inspection</h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-[#a6bdaf]">
                Read-only A, AAAA, CNAME, MX and NS lookups for managed domains. DNS answers are observations,
                not proof of hosting ownership or successful deployment.
              </p>
            </div>
            <span className="rounded-lg border border-[#365a49] px-3 py-2 text-xs text-[#b6d0c0]">No DNS writes</span>
          </div>
          <div className="mt-5 flex flex-wrap items-end gap-3">
            <label className="min-w-0 flex-1 text-sm text-[#b6d0c0] sm:max-w-sm">
              Domain
              <select value={domain} onChange={e=>{const value=e.target.value as (typeof domains)[number];setDomain(value);setDns(null);setError("");}}
                className="mt-2 block w-full min-w-0 rounded-xl border border-[#365a49] bg-[#0d1b15] p-3 text-base text-white">
                {domains.map(item=><option key={item} value={item}>{item}</option>)}
              </select>
            </label>
            <button type="button" className={button} disabled={loading} onClick={()=>void inspect(domain)}>
              <RefreshCw size={16} className={loading?"animate-spin":""}/>
              {loading?"Checking…":"Inspect DNS"}
            </button>
          </div>
          {error&&<p role="alert" className="mt-4 rounded-xl border border-red-500/40 bg-red-950/30 p-4 text-sm text-red-200">{error}</p>}
          {dns&&<div aria-live="polite" className="mt-5">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#9fb4a9]">
              <span>{dns.domain} · {dns.records.length} records</span>
              <span>Checked {new Date(dns.checkedAt).toLocaleString()}</span>
            </div>
            <div className="mt-3 min-w-0 overflow-x-auto rounded-xl border border-[#365a49]">
              <table className="min-w-[540px] w-full text-left text-xs">
                <thead className="bg-[#173326] text-[#b8d7c7]"><tr>
                  <th className="p-3">Type</th><th className="p-3">Name</th>
                  <th className="p-3">Value</th><th className="p-3">TTL</th>
                </tr></thead>
                <tbody>{dns.records.map((item,index)=><tr key={item.type+item.name+index} className="border-t border-[#304739]">
                  <td className="p-3 font-semibold">{item.type}</td>
                  <td className="p-3 break-all">{item.name}</td>
                  <td className="p-3 break-all font-mono">{item.content}</td>
                  <td className="p-3">{item.ttl}s</td>
                </tr>)}
                {!dns.records.length&&<tr><td colSpan={4} className="p-4 text-[#acc5b5]">No records returned.</td></tr>}
                </tbody>
              </table>
            </div>
            {dns.errors.length>0&&<p role="status" className="mt-3 text-xs text-amber-200">{dns.errors.join(" · ")}</p>}
          </div>}
        </section>

        <footer className="mt-6 flex gap-3 rounded-xl border border-[#2d4a3f] bg-[#11261f] p-4 text-xs leading-6 text-[#a7c5b4]">
          <ShieldCheck size={19} className="mt-0.5 shrink-0 text-[#75e7bf]"/>
          <p>PINCODE IT Admin keeps provider permissions separate. cPanel inventory is only queried from the protected console, after server-side credentials are configured. Secrets never appear in this dashboard.</p>
        </footer>
      </div>
    </main>
  </>;
}
