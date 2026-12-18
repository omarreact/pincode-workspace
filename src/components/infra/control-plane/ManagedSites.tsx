import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw, Server, Globe2 } from "lucide-react";

interface ManagedSite {
  key: string;
  name: string;
  siteType: string;
  hosting: "vercel" | "external" | "hybrid";
  status: string;
  stage: string;
  domain?: string;
  cmsOrigin?: string;
  repo?: { fullName: string; url: string };
  project?: { id: string; name: string; linked: boolean };
}
export default function ManagedSites() {
  const [sites, setSites] = useState<ManagedSite[]>([]);
  const [error, setError] = useState("");
  const [warning, setWarning] = useState("");
  const [loading, setLoading] = useState(true);
  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const response = await fetch("/api/infra/control-plane/catalog", { cache: "no-store", credentials: "same-origin" });
      const payload = await response.json() as { error?: string; warning?: string; projects?: ManagedSite[] };
      if (!response.ok) throw new Error(payload.error || "Project registry could not load");
      setSites(payload.projects || []);
      setWarning(payload.warning || "");
      setError("");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Registry request failed");
    } finally { setLoading(false); }
  }, []);
  useEffect(() => { void refresh(); }, [refresh]);
  return <section className="mt-10 min-w-0 space-y-4" aria-label="Managed projects">
    <header className="flex flex-wrap items-center justify-between gap-3">
      <div><h2 className="text-xl font-bold">Managed websites</h2><p className="mt-1 text-sm text-[#66766d]">Websites created and managed through your control plane.</p></div>
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Refresh managed websites" disabled={loading} onClick={() => void refresh()} className="rounded-lg border border-[#dce9e0] px-3 py-2 text-sm"><RefreshCw size={17} className={loading ? "animate-spin" : ""}/></button>
        <a href="/infra/control-plane" className="inline-flex items-center gap-2 rounded-lg bg-[#00b980] px-4 py-2 text-sm font-semibold text-[#0d4033]">Create website <ArrowUpRight size={16}/></a>
      </div>
    </header>
    {error && <p role="alert" className="rounded-xl border border-amber-600/40 p-4 text-sm text-amber-900 bg-amber-50">{error}</p>}
    {warning && <p role="status" className="rounded-xl border border-[#dce9e0] p-3 text-xs text-[#66766d]">{warning}</p>}
    {!error && !loading && sites.length === 0 && <p className="rounded-xl border border-dashed border-[#dce9e0] p-5 text-sm text-[#66766d]">Your next website starts here. Create a website to add it to this workspace.</p>}
    {loading && <div role="status" className="registry-loading"><RefreshCw size={18} className="animate-spin"/> Loading managed websites…</div>}
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {sites.map(site => <article key={site.key} className="min-w-0 space-y-3 rounded-xl border border-[#dce9e0] bg-white p-5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">{site.hosting === "external" ? <Server size={19} className="shrink-0 text-[#008f64]"/> : <Globe2 size={19} className="shrink-0 text-[#008f64]"/>}<h3 className="truncate font-bold">{site.name}</h3></div>
          <span className="shrink-0 rounded-full bg-[#e6f7ee] px-2 py-1 text-[10px] text-[#24583e]">{site.status.replaceAll("_"," ")}</span>
        </div>
        <p className="text-xs text-[#66766d]">{site.siteType} · {site.hosting}</p>
        {site.domain && <p className="break-all text-xs text-[#476b55]">{site.domain}</p>}
        <div className="flex flex-wrap gap-3 text-xs text-[#007b55]">
          {site.repo && <a href={site.repo.url} rel="noopener noreferrer" target="_blank" className="underline">GitHub</a>}
          {site.project && <a href={"https://vercel.com/omarreacts-projects/" + encodeURIComponent(site.project.name)} rel="noopener noreferrer" target="_blank" className="underline">Vercel</a>}
          <a href="/infra/hosting" className="underline">Hosting</a>
        </div>
      </article>)}
    </div>
  </section>;
}
