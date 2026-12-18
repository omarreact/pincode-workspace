import { useCallback, useEffect, useState, type FormEvent } from "react";
import { BriefcaseBusiness, Building2, FolderKanban, History, RefreshCw, ArrowRight, Search } from "lucide-react";
import type { AgencyRole } from "@/server/infra/types/agency";
import LeadContactDetails from "./LeadContactDetails";

type Lead = { id: string; name: string; email: string; company: string; source: string; status: string;
  notes: string; revision: number; clientTenantId?: string; phone?: string; whatsapp?: string;
  preferredContact?: string; service?: string; priority?: string; timeline?: string; createdAt?: number };
type Client = { id: string; name: string; contactEmail: string; revision: number; active: boolean };
type Event = { id: string; tenantId: string; action: string; entityId: string; actorId: string; at: number };
type Tab = "leads" | "clients" | "projects" | "audit";
type ResponseData<T> = { total?: number; capped?: boolean; error?: string } & T;
async function api<T>(url: string, body?: unknown): Promise<T> {
  const response = await fetch(url, { method: body ? "POST" : "GET", credentials: "same-origin",
    cache: "no-store", ...(body ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {}) });
  const data = await response.json() as ResponseData<T>;
  if (!response.ok) throw new Error(data.error || "Request could not be completed");
  return data as T;
}
const field = "w-full min-w-0 rounded-xl border border-[#cbded2] bg-[#f8faf8] px-3.5 py-3 text-sm text-[#101714] outline-none focus:border-[#00b980]";
const btn = "min-h-11 rounded-xl bg-[#008f64] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0d4033] disabled:opacity-50";
const softBtn = "min-h-11 rounded-xl border border-[#cbded2] bg-white px-3 py-2 text-xs font-semibold text-[#0d4033] hover:border-[#00b980] disabled:opacity-50";
const statusOptions = ["new", "contacted", "qualified", "proposal", "won", "lost"];

export default function AgencyOperations({ role, writesEnabled }: { role: AgencyRole; writesEnabled: boolean }) {
  const [tab, setTab] = useState<Tab>("leads");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [capped, setCapped] = useState(false);
  const [statusFilter, setStatusFilter] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [notes, setNotes] = useState("");
  const [clientId, setClientId] = useState("");
  const [newClientSlug, setNewClientSlug] = useState("");
  const [editingClientId, setEditingClientId] = useState("");
  const [editName, setEditName] = useState("");
  const [editEmail, setEditEmail] = useState("");
  const [projectName, setProjectName] = useState("");
  const [projectSlug, setProjectSlug] = useState("");
  const [projectDomain, setProjectDomain] = useState("");
  const [chosenLead, setChosenLead] = useState("");
  const [chosenLeadSlug, setChosenLeadSlug] = useState("");
  const isAdmin = role === "admin";
  const refresh = useCallback(async () => {
    setLoading(true); setMessage("");
    try {
      if (tab === "leads") {
        const q = new URLSearchParams({ page: String(page), pageSize: "20", search });
        if (statusFilter) q.set("status", statusFilter);
        const data = await api<{ leads: Lead[]; total: number; capped: boolean }>("/api/infra/agency/crm/leads?" + q);
        setLeads(data.leads); setTotal(data.total); setCapped(data.capped);
      } else if (tab === "clients" || tab === "projects") {
        const q = new URLSearchParams({ page: String(tab === "clients" ? page : 1),
          pageSize: "50", search: tab === "clients" ? search : "" });
        const data = await api<{ clients: Client[]; total: number; capped: boolean }>("/api/infra/agency/clients?" + q);
        setClients(data.clients); setTotal(data.total); setCapped(data.capped);
        if (!clientId && data.clients.length) setClientId(data.clients[0].id);
      } else if (isAdmin) {
        const data = await api<{ events: Event[]; capped: boolean }>("/api/infra/agency/audit");
        setEvents(data.events); setTotal(data.events.length); setCapped(data.capped);
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to load agency records");
    } finally { setLoading(false); }
  }, [tab, page, search, statusFilter, isAdmin, clientId]);
  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (tab !== "leads") return;
    const timer = window.setInterval(() => { if (document.visibilityState === "visible") void refresh(); }, 30000);
    return () => window.clearInterval(timer);
  }, [tab, refresh]);
  async function submit(event: FormEvent, body: unknown, after: () => void = () => {}) {
    event.preventDefault();
    setLoading(true); setMessage("");
    try {
      const endpoint = tab === "leads" ? "/api/infra/agency/crm/leads" :
        tab === "clients" ? "/api/infra/agency/clients" : "/api/infra/agency/projects/management";
      await api(endpoint, body);
      after();
      setLoading(false);
      await refresh();
      setMessage("Saved successfully.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Unable to save");
      setLoading(false);
    }
  }
  async function updateLead(lead: Lead, status: string) {
    setLoading(true); setMessage("");
    try {
      await api("/api/infra/agency/crm/leads", { action: "update", id: lead.id,
        revision: lead.revision, status });
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Update failed"); }
    finally { setLoading(false); }
  }
  async function convertLead(event: FormEvent) {
    event.preventDefault();
    const lead = leads.find(x => x.id === chosenLead);
    if (!lead) return;
    setLoading(true); setMessage("");
    try {
      await api("/api/infra/agency/crm/leads", { action: "convert", id: lead.id,
        revision: lead.revision, tenantId: chosenLeadSlug, clientName: lead.company });
      setChosenLead(""); setChosenLeadSlug("");
      setMessage("Lead converted into a client organization.");
      await refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Conversion failed"); }
    finally { setLoading(false); }
  }
  const tabs: { id: Tab; label: string; icon: typeof Search }[] = [
    { id: "leads", label: "Enquiries & leads", icon: BriefcaseBusiness },
    { id: "clients", label: "Clients", icon: Building2 },
    { id: "projects", label: "Create project", icon: FolderKanban },
    ...(isAdmin ? [{ id: "audit" as const, label: "Audit trail", icon: History }] : []),
  ];

  useEffect(() => {
    const activate = (fragment: string) => {
      const hash = fragment.startsWith("#") ? fragment : "#" + fragment;
      const requested: Tab | null = hash === "#operations-leads" ? "leads"
        : hash === "#operations-clients" ? "clients"
        : hash === "#operations-projects" ? "projects"
        : hash === "#operations-audit" && isAdmin ? "audit" : null;
      if (!requested) return;
      setTab(requested); setPage(1); setSearch(""); setStatusFilter("");
      document.getElementById("operations")?.scrollIntoView({ block: "start" });
    };
    const onHashChange = () => activate(window.location.hash);
    const onNavigation = (event: globalThis.Event) => activate((event as globalThis.CustomEvent<string>).detail);
    onHashChange();
    window.addEventListener("hashchange", onHashChange);
    window.addEventListener("pincode:agency-tab", onNavigation);
    return () => {
      window.removeEventListener("hashchange", onHashChange);
      window.removeEventListener("pincode:agency-tab", onNavigation);
    };
  }, [isAdmin]);
  return <section id="operations" className="min-w-0 scroll-mt-24 space-y-5">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div><p className="text-xs font-bold uppercase tracking-[.16em] text-[#008f64]">Agency operations / Firestore</p>
        <h2 className="mt-2 text-2xl font-bold text-[#101714]">Manage the agency workflow</h2>
        <p className="mt-1 text-sm text-[#66766d]">Real records, server-enforced access control and traceable changes.</p></div>
      <button type="button" onClick={() => void refresh()} disabled={loading} className={softBtn}>
        <RefreshCw size={15} className={loading ? "mr-2 inline animate-spin" : "mr-2 inline"}/>Refresh</button>
    </div>
    {!writesEnabled && <div role="status" className="rounded-xl border border-[#e2bf8c] bg-[#fff8ea] p-4 text-sm text-[#704a21]">
      Read-only setup mode: configure Firebase server credentials, rules, and AGENCY_OPERATIONS_ENABLED=true before enabling new records, uploads and approvals.</div>}
    <nav aria-label="Agency modules" className="responsive-pills flex min-w-0 flex-wrap gap-2">
      {tabs.map(item => <button key={item.id} type="button" onClick={() => { setTab(item.id); setPage(1); setSearch(""); setStatusFilter(""); }}
        aria-pressed={tab === item.id} className={tab === item.id
          ? "inline-flex items-center gap-2 rounded-xl bg-[#0d4033] px-4 py-3 text-sm font-semibold text-white"
          : "inline-flex items-center gap-2 rounded-xl border border-[#cbded2] bg-white px-4 py-3 text-sm text-[#24583e]"}>
        <item.icon size={16}/>{item.label}</button>)}
    </nav>
    {message && <div role="status" className="rounded-xl border border-[#cbded2] bg-[#f4f9f5] p-4 text-sm text-[#24583e]">{message}</div>}
    {tab === "leads" && <>
      <form onSubmit={e => void submit(e, { action: "create", name, email, company, notes },
        () => {setName("");setEmail("");setCompany("");setNotes("");})}
        className="responsive-form-grid grid min-w-0 gap-3 rounded-2xl border border-[#dce9e0] bg-white p-4 shadow-sm sm:p-5 lg:grid-cols-4">
        <h3 className="col-span-full text-base font-bold">Add a lead</h3>
        <label className="text-xs text-[#66766d]">Contact name<input required minLength={2} maxLength={120} className={"mt-2 "+field} value={name} onChange={e=>setName(e.target.value)}/></label>
        <label className="text-xs text-[#66766d]">Email<input required type="email" className={"mt-2 "+field} value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <label className="text-xs text-[#66766d]">Company<input required minLength={2} maxLength={160} className={"mt-2 "+field} value={company} onChange={e=>setCompany(e.target.value)}/></label>
        <label className="text-xs text-[#66766d]">Notes<input maxLength={2000} className={"mt-2 "+field} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
        <button type="submit" className={btn+" lg:col-span-4"} disabled={loading||!writesEnabled}>Save lead <ArrowRight size={15} className="ml-2 inline"/></button>
      </form>
      <div className="min-w-0 rounded-2xl border border-[#dce9e0] bg-white p-4 sm:p-5">
        <div className="responsive-stack mb-4 flex min-w-0 flex-wrap gap-3">
          <input className={field+" min-w-0 flex-1"} aria-label="Search leads" placeholder="Search names, organizations, email"
            value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}}/>
          <select className={field+" max-w-44"} aria-label="Filter lead status" value={statusFilter} onChange={e=>{setStatusFilter(e.target.value);setPage(1);}}>
            <option value="">All stages</option>{statusOptions.map(s=><option key={s} value={s}>{s}</option>)}
          </select>
        </div>
        {!leads.length && !loading && <p className="py-8 text-sm text-[#66766d]">No leads match the current filters.</p>}
        <div className="space-y-3">{leads.map(lead => <article key={lead.id} className="min-w-0 break-words rounded-xl border border-[#dce9e0] p-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 break-words"><h4 className="font-bold">{lead.company}</h4><p className="break-all text-xs text-[#66766d]">{lead.name} · {lead.email}</p></div>
            <label className="block min-w-0 text-xs text-[#66766d]">Stage
              <select disabled={loading||!writesEnabled||Boolean(lead.clientTenantId)} value={lead.status}
                onChange={e=>void updateLead(lead,e.target.value)} className={"ml-2 "+field}>
                {statusOptions.map(s=><option key={s} value={s}>{s}</option>)}
              </select></label>
          </div>
          {lead.notes && <p className="mt-2 text-xs text-[#66766d]">{lead.notes}</p>}
          <LeadContactDetails lead={lead}/>
          {lead.clientTenantId ? <p className="mt-3 text-xs font-semibold text-[#008f64]">Converted to {lead.clientTenantId}</p> :
            ["qualified","proposal","won"].includes(lead.status) && <>
              <button type="button" className={softBtn+" mt-3"} disabled={!writesEnabled}
                onClick={()=>{setChosenLead(chosenLead===lead.id?"":lead.id);setChosenLeadSlug("");}}>Convert to client</button>
              {chosenLead===lead.id && <form onSubmit={e=>void convertLead(e)} className="mt-3 flex flex-wrap gap-2">
                <label className="flex-1 text-xs">Organization slug<input className={"mt-1 "+field} required pattern="[a-z0-9][a-z0-9-]{1,47}"
                  placeholder="example-company" value={chosenLeadSlug} onChange={e=>setChosenLeadSlug(e.target.value)}/></label>
                <button className={btn+" self-end"} type="submit" disabled={loading}>Convert</button>
              </form>}
            </>}
        </article>)}</div>
      </div>
    </>}
    {tab === "clients" && <>
      {isAdmin && <form onSubmit={e=>void submit(e, { action: "create", tenantId: newClientSlug, name: company, contactEmail: email },
        () => {setNewClientSlug("");setCompany("");setEmail("");})}
        className="responsive-form-grid grid min-w-0 gap-3 rounded-2xl border border-[#dce9e0] bg-white p-4 sm:p-5 md:grid-cols-3">
        <h3 className="col-span-full font-bold">Create client organization</h3>
        <label className="text-xs">Unique slug<input className={"mt-2 "+field} required pattern="[a-z0-9][a-z0-9-]{1,47}" value={newClientSlug} onChange={e=>setNewClientSlug(e.target.value)}/></label>
        <label className="text-xs">Organization<input className={"mt-2 "+field} required value={company} onChange={e=>setCompany(e.target.value)}/></label>
        <label className="text-xs">Contact email<input type="email" className={"mt-2 "+field} required value={email} onChange={e=>setEmail(e.target.value)}/></label>
        <button className={btn+" md:col-span-3"} type="submit" disabled={loading||!writesEnabled}>Create organization</button>
      </form>}
      <div className="rounded-2xl border border-[#dce9e0] bg-white p-5">
        <input className={field} value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} aria-label="Search organizations" placeholder="Search organizations"/>
        <div className="mt-4 grid min-w-0 gap-3 sm:grid-cols-2">{clients.map(c=><article key={c.id} className="rounded-xl border border-[#dce9e0] p-4">
          <strong>{c.name}</strong><span className="ml-2 rounded-md bg-[#e6f7ee] px-2 py-1 text-[10px] text-[#008f64]">{c.id}</span>
          <p className="mt-2 break-all text-sm text-[#66766d]">{c.contactEmail || "No contact email on record"}</p>
          <p className="mt-2 text-xs text-[#66766d]">{c.active?"Active":"Inactive"} · Version {c.revision}</p>
          {isAdmin && <button type="button" className={softBtn+" mt-3"} disabled={!writesEnabled}
            onClick={()=>{setEditingClientId(editingClientId===c.id?"":c.id);setEditName(c.name);setEditEmail(c.contactEmail);}}>Edit organization</button>}
          {editingClientId===c.id&&isAdmin&&<form className="mt-3 space-y-2" onSubmit={e=>void submit(e,{
            action:"update",tenantId:c.id,revision:c.revision,name:editName,contactEmail:editEmail},
            ()=>setEditingClientId(""))}>
            <label className="block text-xs">Organization<input required className={"mt-1 "+field}
              value={editName} onChange={e=>setEditName(e.target.value)}/></label>
            <label className="block text-xs">Contact email<input required type="email" className={"mt-1 "+field}
              value={editEmail} onChange={e=>setEditEmail(e.target.value)}/></label>
            <button type="submit" className={btn} disabled={loading||!writesEnabled}>Save changes</button>
          </form>}
        </article>)}</div>
        {!clients.length&&!loading && <p className="mt-4 text-sm text-[#66766d]">No client organizations yet.</p>}
      </div>
    </>}
    {tab === "projects" && <form className="responsive-form-grid grid min-w-0 gap-4 rounded-2xl border border-[#dce9e0] bg-white p-4 sm:p-6 md:grid-cols-2"
      onSubmit={e=>void submit(e, {tenantId:clientId,name:projectName,slug:projectSlug,domain:projectDomain,description:notes},
        ()=>{setProjectName("");setProjectSlug("");setProjectDomain("");setNotes("");})}>
      <h3 className="col-span-full text-lg font-bold">Create project record</h3>
      {isAdmin && <a href="/infra/control-plane" className="col-span-full inline-flex items-center gap-2 rounded-xl bg-[#0d4033] px-4 py-3 text-sm font-semibold text-white">Launch a deployable website — choose HTML, React, Next.js, WordPress, Node.js or PHP <ArrowRight size={16}/></a>}
      <p className="col-span-full text-xs text-[#66766d]">This creates a project and its chat rooms. GitHub/Vercel provisioning is a separate gated operation; no deployment is claimed here.</p>
      <label className="text-xs">Client organization<select required className={"mt-2 "+field} value={clientId} onChange={e=>setClientId(e.target.value)}>
        <option value="">Select an organization</option>{clients.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="text-xs">Project name<input required minLength={2} className={"mt-2 "+field} value={projectName} onChange={e=>setProjectName(e.target.value)}/></label>
      <label className="text-xs">Project slug<input required pattern="[a-z0-9][a-z0-9-]{1,47}" className={"mt-2 "+field} value={projectSlug} onChange={e=>setProjectSlug(e.target.value)}/></label>
      <label className="text-xs">Domain (optional)<input className={"mt-2 "+field} placeholder="example.com" value={projectDomain} onChange={e=>setProjectDomain(e.target.value)}/></label>
      <label className="col-span-full text-xs">Project description<textarea className={"mt-2 "+field} rows={3} maxLength={2000} value={notes} onChange={e=>setNotes(e.target.value)}/></label>
      <button className={btn+" col-span-full"} type="submit" disabled={loading||!writesEnabled||!isAdmin}>Create project record</button>
      {!isAdmin && <p className="col-span-full text-xs text-[#66766d]">Only global administrators may create client projects.</p>}
    </form>}
    {tab === "audit" && isAdmin && <div className="rounded-2xl border border-[#dce9e0] bg-white p-5">
      <h3 className="mb-4 text-base font-bold">Append-only activity records</h3>
      {events.length===0&&!loading&&<p className="text-sm text-[#66766d]">No recorded operations.</p>}
      <div className="space-y-2">{events.map(item=><div key={item.id} className="flex flex-wrap justify-between gap-3 border-b border-[#eef2ed] py-3 text-xs">
        <span><strong className="text-[#0d4033]">{item.action}</strong><span className="ml-2 text-[#66766d]">{item.tenantId} · {item.entityId.slice(0,8)}</span></span>
        <span className="text-[#66766d]">{new Date(item.at).toLocaleString()}</span>
      </div>)}</div>
    </div>}
    {tab !== "projects" && tab !== "audit" && <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#66766d]">
      <span>{total} matched{capped ? " (first 500 records only)" : ""}</span>
      <div className="flex items-center gap-2">
        <button className={softBtn} disabled={page===1||loading} onClick={()=>setPage(n=>Math.max(1,n-1))}>Previous</button>
        <span>Page {page}</span>
        <button className={softBtn} disabled={loading||page* (tab === "leads" ?20:50)>=total} onClick={()=>setPage(n=>n+1)}>Next</button>
      </div>
    </div>}
  </section>;
}

