import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle, ArrowUpRight, BookOpen, CheckCircle2, ChevronRight, ExternalLink,
  GitBranch, GitFork, Github, Globe2, LockKeyhole, RefreshCw, Search,
  ShieldCheck, Star, Archive, SlidersHorizontal, Code2,
} from "lucide-react";
import type { RepositoryCatalog, RepositoryItem } from "@/server/infra/github/repositories";

type VisibilityFilter = "all" | "public" | "private" | "archived" | "forks";
type Sort = "recent" | "name" | "stars";

const filterNames: { id: VisibilityFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "public", label: "Public" },
  { id: "private", label: "Private" },
  { id: "archived", label: "Archived" },
  { id: "forks", label: "Forks" },
];

const button = "inline-flex items-center justify-center gap-2 rounded-lg border border-[#cbded2] bg-[#ffffff] px-3.5 py-2 text-xs font-semibold text-[#24583e] transition hover:border-[#00b980] hover:text-[#006f4e] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#00b980] disabled:opacity-40";
const languageColors: Record<string, string> = {
  TypeScript: "bg-sky-400", JavaScript: "bg-yellow-400", HTML: "bg-orange-400",
  CSS: "bg-purple-400", Python: "bg-blue-500", PHP: "bg-indigo-400",
  Java: "bg-red-400", Dart: "bg-cyan-400",
};

function dateLabel(value: string | null): string {
  if (!value) return "No activity reported";
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "No activity reported" : d.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function Card({ repo }: { repo: RepositoryItem }) {
  return <article className="group flex min-w-0 flex-col rounded-2xl border border-[#dce9e0] bg-[#ffffff] p-5 transition hover:border-[#00b980] hover:bg-[#f3faf5]">
    <div className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#cde5d5] bg-[#e6f7ee] text-[#008f64]"><Github size={20}/></span>
        <div className="min-w-0">
          <a href={repo.url} target="_blank" rel="noopener noreferrer"
            className="block truncate text-base font-bold text-[#101714] hover:text-[#006f4e]" title={repo.fullName}>{repo.name}</a>
          <span className="block truncate text-xs text-[#66766d]" title={repo.fullName}>{repo.fullName}</span>
        </div>
      </div>
      <span className={"inline-flex shrink-0 items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-bold uppercase tracking-wide " +
        (repo.visibility === "private" ? "border-[#d5b58f] bg-[#fff4e8] text-[#80542c]" : "border-[#bfe0cc] bg-[#e6f7ee] text-[#21643f]")}>
        {repo.visibility === "private" ? <LockKeyhole size={11}/> : <Globe2 size={11}/>} {repo.visibility}
      </span>
    </div>
    <p className="mt-4 line-clamp-2 min-h-10 text-sm leading-5 text-[#59695e]">{repo.description || "No repository description provided."}</p>
    <div className="mt-3 flex min-h-6 flex-wrap items-center gap-2">
      {repo.archived && <span className="inline-flex items-center gap-1 rounded-md bg-[#fff4e8] px-2 py-1 text-[10px] font-semibold text-[#80542c]"><Archive size={11}/> Archived</span>}
      {repo.fork && <span className="inline-flex items-center gap-1 rounded-md bg-[#eaf1ff] px-2 py-1 text-[10px] font-semibold text-[#215f9d]"><GitFork size={11}/> Fork</span>}
      {repo.language && <span className="inline-flex items-center gap-1.5 rounded-md bg-[#eef7f1] px-2 py-1 text-[10px] text-[#355e45]">
        <span className={"h-2 w-2 rounded-full " + (languageColors[repo.language] || "bg-[#32885d]")}/>{repo.language}</span>}
    </div>
    <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-[#dce9e0] pt-4 text-xs text-[#59695e]">
      <span className="inline-flex items-center gap-1.5"><GitBranch size={13}/><span className="max-w-24 truncate" title={repo.defaultBranch}>{repo.defaultBranch}</span></span>
      <span className="inline-flex items-center gap-1.5"><Star size={13}/>{repo.stars}</span>
      <span className="inline-flex items-center gap-1.5"><GitFork size={13}/>{repo.forks}</span>
      <span className="ml-auto text-[#68796d]">Updated {dateLabel(repo.pushedAt || repo.updatedAt)}</span>
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <a href={"/infra/repositories/"+encodeURIComponent(repo.name)} className={button+" border-[#a0d4b5] bg-[#e6f7ee] text-[#006f4e]"}>Manage files <Code2 size={13}/></a>
      <a href={repo.url} target="_blank" rel="noopener noreferrer" className={button}>GitHub <ArrowUpRight size={13}/></a>
      <a href={repo.url + "/actions"} target="_blank" rel="noopener noreferrer" className={button}>Actions <ExternalLink size={12}/></a>
      {repo.homepage && <a href={repo.homepage} target="_blank" rel="noopener noreferrer" className={button} title="Open repository website">Website <ExternalLink size={12}/></a>}
    </div>
  </article>;
}

export default function RepositoryExplorer({ mode = "embedded" }: { mode?: "embedded" | "full" }) {
  const [catalog, setCatalog] = useState<RepositoryCatalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<VisibilityFilter>("all");
  const [sort, setSort] = useState<Sort>("recent");
  const [visible, setVisible] = useState(mode === "embedded" ? 12 : 24);

  const reload = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/infra/github/repositories", {
        cache: "no-store",
        credentials: "same-origin",
      });
      const body: unknown = await response.json();
      if (!response.ok) {
        const issue = body && typeof body === "object" && "error" in body ? (body as { error?: unknown }).error : "";
        throw new Error(typeof issue === "string" && issue ? issue : "GitHub request failed");
      }
      setCatalog(body as RepositoryCatalog);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Repository list unavailable");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void reload(); }, [reload]);

  const filtered = useMemo(() => {
    const search = query.trim().toLowerCase();
    const repos = (catalog?.repositories || []).filter(repo => {
      const visibleByType = filter === "all" ||
        (filter === "public" && repo.visibility === "public") ||
        (filter === "private" && repo.visibility === "private") ||
        (filter === "archived" && repo.archived) ||
        (filter === "forks" && repo.fork);
      return visibleByType && (!search ||
        (repo.fullName + " " + (repo.description || "") + " " + (repo.language || "")).toLowerCase().includes(search));
    });
    repos.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      if (sort === "stars") return b.stars - a.stars || a.name.localeCompare(b.name);
      return (Date.parse(b.pushedAt || b.updatedAt || "") || 0) -
        (Date.parse(a.pushedAt || a.updatedAt || "") || 0) || a.name.localeCompare(b.name);
    });
    return repos;
  }, [catalog, query, filter, sort]);

  function changeFilter(next: VisibilityFilter) { setFilter(next); setVisible(mode === "embedded" ? 12 : 24); }
  function changeQuery(next: string) { setQuery(next); setVisible(mode === "embedded" ? 12 : 24); }

  return <section id="github-repositories" aria-label="GitHub repository directory" className="min-w-0">
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {mode === "embedded" && <p className="mb-2 text-[11px] font-extrabold uppercase tracking-[.18em] text-[#006f4e]">Connected Source Control</p>}
        <h2 className="text-2xl font-bold tracking-tight text-[#101714]">GitHub repositories</h2>
        <p className="mt-2 text-sm leading-6 text-[#66766d]">
          {loading && !catalog ? "Loading repositories from GitHub…" : catalog ?
            catalog.total + " accessible repositories for " + catalog.owner + " · refreshed on demand" :
            "Connect your source control to browse repositories."}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {mode === "embedded" && <a href="/infra/repositories" className={button + " border-[#b8dcc8] bg-[#dff8ef] text-[#006f4e]"}>Open directory <ChevronRight size={15}/></a>}
        <button type="button" className={button} disabled={loading} onClick={() => void reload()}>
          <RefreshCw size={15} className={loading ? "animate-spin" : ""}/>{loading ? "Refreshing…" : "Refresh GitHub"}
        </button>
      </div>
    </div>

    {error && <div role="alert" className="mt-5 flex items-start gap-3 rounded-xl border border-red-500/40 bg-[#fff2f0] p-4 text-sm text-[#982e2c]">
      <AlertCircle size={18} className="shrink-0"/><span>{error}{catalog && " · Previously loaded results remain visible."}</span>
    </div>}

    {catalog && <>
      <div className="mt-5 grid min-w-0 grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
        {[
          { label: "Accessible", value: catalog.total, icon: BookOpen },
          { label: "Public", value: catalog.publicCount, icon: Globe2 },
          { label: "Private", value: catalog.privateCount, icon: LockKeyhole },
          { label: "Archived", value: catalog.archivedCount, icon: Archive },
        ].map(item => <div key={item.label} className="rounded-xl border border-[#dce9e0] bg-[#ffffff] p-4">
          <span className="flex items-center gap-2 text-xs text-[#66766d]"><item.icon size={15}/>{item.label}</span>
          <strong className="mt-2 block text-2xl font-bold text-[#101714]">{item.value}</strong>
        </div>)}
      </div>
      <div className={"mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs leading-5 " +
        (catalog.mode === "public_only" || catalog.truncated ? "border-[#d5b58f] bg-[#fff5e9] text-[#80542c]" :
          "border-[#bfe5cd] bg-[#e6f7ee] text-[#24583e]")}>
        {catalog.mode === "public_only" ? <AlertCircle size={17} className="mt-0.5 shrink-0"/> : <ShieldCheck size={17} className="mt-0.5 shrink-0"/>}
        <span>{catalog.notice} Last checked {new Date(catalog.checkedAt).toLocaleString()}.</span>
      </div>
    </>}

    <div className="mt-6 min-w-0 rounded-xl border border-[#dce9e0] bg-[#ffffff] p-3 sm:p-4">
      <div className="flex flex-wrap items-center gap-3">
        <label className="relative w-full min-w-0 flex-1 sm:min-w-[200px]">
          <span className="sr-only">Search repositories</span>
          <Search size={17} className="pointer-events-none absolute left-3.5 top-3.5 text-[#66766d]"/>
          <input value={query} onChange={e => changeQuery(e.target.value)}
            placeholder="Search by name, description, language…"
            className="w-full rounded-lg border border-[#cbded2] bg-[#f8faf8] py-3 pl-10 pr-3 text-sm text-[#101714] outline-none placeholder:text-[#87948a] focus:border-[#00b980]"/>
        </label>
        <label className="inline-flex min-w-0 flex-wrap items-center gap-2 text-xs text-[#59695e]"><SlidersHorizontal size={15}/> Sort
          <select aria-label="Sort GitHub repositories" value={sort} onChange={e => {setSort(e.target.value as Sort);setVisible(mode === "embedded" ? 12 : 24);}}
            className="rounded-lg border border-[#cbded2] bg-[#f8faf8] px-3 py-3 text-sm text-[#101714]">
            <option value="recent">Recently pushed</option><option value="name">Name A–Z</option><option value="stars">Most stars</option>
          </select>
        </label>
      </div>
      <div className="responsive-pills mt-4 flex min-w-0 flex-wrap gap-2" role="group" aria-label="Filter repositories">
        {filterNames.map(option => <button key={option.id} type="button" aria-pressed={filter === option.id} onClick={() => changeFilter(option.id)}
          className={"rounded-lg px-3.5 py-2 text-xs font-semibold transition " +
            (filter === option.id ? "bg-[#00b980] text-[#0d4033]" : "border border-[#cbded2] text-[#355e45] hover:border-[#00b980]")}>{option.label}</button>)}
      </div>
    </div>

    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-xs text-[#59695e]" role="status">
      <span>{catalog ? filtered.length + " matching repositories" : loading ? "Retrieving repository metadata…" : "Repository results unavailable"}</span>
      {catalog && <span>{Math.min(filtered.length, visible)} of {filtered.length} displayed</span>}
    </div>
    <div className="mt-3 grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
      {filtered.slice(0, visible).map(repo => <Card key={repo.id} repo={repo}/>)}
    </div>
    {loading && !catalog && <div className="mt-4 grid gap-4 md:grid-cols-2 2xl:grid-cols-3" role="status" aria-label="Loading repositories">
      {[0, 1, 2, 3, 4, 5].map(id => <div key={id} className="h-60 animate-pulse rounded-2xl border border-[#dce9e0] bg-[#e6f7ee]"/>)}
    </div>}
    {!loading && catalog && filtered.length === 0 && <p className="mt-4 rounded-xl border border-dashed border-[#a5cbb2] p-10 text-center text-sm text-[#59695e]">
      No repositories match these filters. Change the search or visibility selection.
    </p>}
    {filtered.length > visible && <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
      <button type="button" className={button + " border-[#8eb264] bg-[#e6f7ee] text-[#006f4e]"} onClick={() => setVisible(n => Math.min(n + 24, filtered.length))}>
        Show more repositories <ChevronRight size={16}/>
      </button>
      <button type="button" className={button} onClick={() => setVisible(filtered.length)}>Show all {filtered.length}</button>
    </div>}
    {mode === "full" && <p className="mt-7 flex items-center gap-2 text-xs text-[#66766d]"><CheckCircle2 size={15}/> Repo visibility is determined by GitHub permissions. Use Manage files to browse and edit on protected review branches. Repository metadata is read-only here.</p>}
  </section>;
}
