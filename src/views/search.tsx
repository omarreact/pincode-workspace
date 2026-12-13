import { useQuery } from "@tanstack/react-query";
import { Link, useNavigate } from "@tanstack/react-router";
import { FileText, FolderKanban, ListChecks, MessageSquare, Paperclip, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Input, Page } from "@/components/ui";
import { searchWorkspace } from "@/server/fns";

const ICONS = { Projects: FolderKanban, Tasks: ListChecks, Documents: FileText, Files: Paperclip, Messages: MessageSquare } as const;

export function SearchPage({ q }: { q: string }) {
  const navigate = useNavigate();
  const [text, setText] = useState(q);
  useEffect(() => setText(q), [q]);
  // Update the address as the person types, so results appear inline on this page.
  useEffect(() => {
    const t = window.setTimeout(() => {
      if (text.trim() !== q.trim()) void navigate({ to: "/search", search: { q: text.trim() }, replace: true });
    }, 250);
    return () => window.clearTimeout(t);
  }, [text, q, navigate]);

  const enabled = q.trim().length >= 2;
  const query = useQuery({ queryKey: ["search", q.trim()], queryFn: () => searchWorkspace({ data: { q: q.trim() } }), enabled });
  const groups = useMemo(() => {
    const d = query.data;
    if (!d) return [];
    return [
      { label: "Projects" as const, items: d.projects.map((i) => ({ ...i, to: `/projects/${i.id}` })) },
      { label: "Tasks" as const, items: d.tasks.map((i) => ({ ...i, to: `/tasks?task=${i.id}` })) },
      { label: "Documents" as const, items: d.documents.map((i) => ({ ...i, to: `/knowledge/${i.id}` })) },
      { label: "Files" as const, items: d.files.map((i) => ({ ...i, to: `/files/${i.id}` })) },
      { label: "Messages" as const, items: d.messages.map((i) => ({ ...i, to: `/chat/${i.id}` })) },
    ].filter((g) => g.items.length);
  }, [query.data]);

  return (
    <Page title="Search" lede="Find projects, tasks, documents, files and messages you have access to.">
      <div className="relative max-w-2xl">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" />
        <Input autoFocus value={text} onChange={(e) => setText(e.target.value)} placeholder="Type at least 2 characters" className="pl-9" aria-label="Search the workspace" />
      </div>
      <div className="mt-6 space-y-6">
        {!enabled ? <p className="text-sm text-muted">Start typing to see results here.</p> : null}
        {enabled && query.isFetching && !query.data ? <p className="text-sm text-muted">Searching…</p> : null}
        {enabled && query.data && groups.length === 0 ? <p className="text-sm text-muted">Nothing matched “{q.trim()}”.</p> : null}
        {groups.map((g) => {
          const Icon = ICONS[g.label];
          return (
            <section key={g.label}>
              <h2 className="mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide text-muted uppercase"><Icon className="size-3.5" /> {g.label} <span className="font-normal">({g.items.length})</span></h2>
              <ul className="divide-y divide-line overflow-hidden rounded-md border border-line bg-surface">
                {g.items.map((item) => (
                  <li key={item.to + item.label}>
                    <Link to={item.to as "/dashboard"} className="flex items-center justify-between gap-4 px-4 py-2.5 text-sm hover:bg-surface-2">
                      <span className="min-w-0 truncate font-medium">{item.label}</span>
                      <span className="shrink-0 text-xs text-muted">{item.hint}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
      </div>
    </Page>
  );
}
