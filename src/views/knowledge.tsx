import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button, Card, Empty, Field, Input, Page, Select, Textarea } from "@/components/ui";
import { DOC_LABEL, errText, shortStamp } from "@/lib/workspace/format";
import { deleteDoc, loadDoc, loadDocs, loadProjects, loadRevisions, restoreRevision, saveDoc } from "@/server/fns";

export function KnowledgeIndex({ category, project, q }: { category?: string; project?: string; q?: string }) {
  const docs = useQuery({ queryKey: ["docs", category ?? "", project ?? "", q ?? ""], queryFn: () => loadDocs({ data: { category, projectId: project, q } }) });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  return (
    <Page title={category ? DOC_LABEL[category] ?? "Knowledge" : "Knowledge base"} lede="Notes, decisions, and procedures saved with the project they belong to." actions={<Link to="/knowledge/$id" params={{ id: "new" }} className="pin-btn-primary inline-flex h-10 items-center rounded-full px-4 text-sm font-semibold">New page</Link>}>
      <div className="flex flex-wrap gap-2">
        <Input defaultValue={q ?? ""} placeholder="Search docs" onBlur={(event) => {
          const params = new URLSearchParams();
          if (category) params.set("category", category);
          if (project) params.set("project", project);
          if (event.target.value) params.set("q", event.target.value);
          window.location.assign(`/knowledge${params.toString() ? `?${params}` : ""}`);
        }} />
        <Select value={project ?? ""} onChange={(event) => {
          const params = new URLSearchParams();
          if (category) params.set("category", category);
          if (event.target.value) params.set("project", event.target.value);
          window.location.assign(`/knowledge${params.toString() ? `?${params}` : ""}`);
        }}>
          <option value="">All projects</option>
          {(projects.data ?? []).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
        </Select>
      </div>
      {(docs.data ?? []).length === 0 ? <Empty title="No documents" body="Write the first page so the team can find the decision later." /> : (
        <div className="space-y-2">
          {(docs.data ?? []).map((doc) => (
            <Link key={doc.id} to="/knowledge/$id" params={{ id: doc.id }} className="block rounded-md border border-line bg-surface px-3 py-3">
              <span className="font-medium">{doc.title}</span>
              <span className="mt-1 block text-xs text-muted">{DOC_LABEL[doc.category] ?? doc.category} · {doc.ownerName} · {shortStamp(doc.updatedAt)}</span>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}

export function DocEditor({ id }: { id: string }) {
  const client = useQueryClient();
  const creating = id === "new";
  const loaded = useQuery({ queryKey: ["doc", id], queryFn: () => loadDoc({ data: { id } }), enabled: !creating });
  const projects = useQuery({ queryKey: ["projects"], queryFn: () => loadProjects({ data: {} }) });
  const revisions = useQuery({ queryKey: ["revisions", id], queryFn: () => loadRevisions({ data: { documentId: id } }), enabled: !creating });
  const doc = loaded.data?.doc;
  const [title, setTitle] = useState(doc?.title ?? "");
  const [body, setBody] = useState(doc?.body ?? "");
  const [category, setCategory] = useState(doc?.category ?? "documentation");
  const [projectId, setProjectId] = useState(doc?.projectId ?? "");
  useEffect(() => {
    if (!doc) return;
    setTitle(doc.title);
    setBody(doc.body);
    setCategory(doc.category);
    setProjectId(doc.projectId ?? "");
  }, [doc]);

  return (
    <Page title={creating ? "New document" : title || "Document"} lede="Markdown-style text. Saving keeps a revision you can restore.">
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <form className="space-y-3" onSubmit={async (event) => {
            event.preventDefault();
            try {
              const saved = await saveDoc({ data: { id: creating ? undefined : id, title, body, category, projectId: projectId || null } });
              toast.success("Document saved.");
              await client.invalidateQueries();
              if (creating) window.location.assign(`/knowledge/${saved.doc.id}`);
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Field label="Title"><Input value={title} onChange={(event) => setTitle(event.target.value)} required /></Field>
            <Field label="Category">
              <Select value={category} onChange={(event) => setCategory(event.target.value)}>
                {Object.entries(DOC_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </Select>
            </Field>
            <Field label="Project">
              <Select value={projectId ?? ""} onChange={(event) => setProjectId(event.target.value)}>
                <option value="">Workspace-wide</option>
                {(projects.data ?? []).map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
              </Select>
            </Field>
            <Field label="Body"><Textarea className="min-h-64 font-mono" value={body} onChange={(event) => setBody(event.target.value)} /></Field>
            <div className="flex gap-2">
              <Button type="submit">Save</Button>
              {!creating ? <Button variant="ghost" onClick={async () => { await deleteDoc({ data: { id } }); window.location.assign("/knowledge"); }}>Delete</Button> : null}
            </div>
          </form>
        </Card>
        <div className="space-y-3">
          <Card>
            <h2 className="mb-2 text-sm font-semibold">Preview</h2>
            <Markdown text={body} />
          </Card>
          {!creating ? (
            <Card>
              <h2 className="text-sm font-semibold">Revisions</h2>
              {(revisions.data ?? []).map((revision) => (
                <div key={revision.id} className="mt-2 flex items-center justify-between text-sm">
                  <span>{shortStamp(revision.createdAt)}</span>
                  <button className="text-xs text-accent" onClick={async () => { await restoreRevision({ data: { revisionId: revision.id } }); await client.invalidateQueries(); toast.success("Revision restored."); }}>Restore</button>
                </div>
              ))}
              {(loaded.data?.children ?? []).length ? (
                <div className="mt-3">
                  <h3 className="text-sm font-semibold">Nested pages</h3>
                  {loaded.data?.children.map((child) => <Link key={child.id} to="/knowledge/$id" params={{ id: child.id }} className="block text-sm text-accent">{child.title}</Link>)}
                </div>
              ) : null}
            </Card>
          ) : null}
        </div>
      </div>
    </Page>
  );
}

function Markdown({ text }: { text: string }) {
  const lines = text.split("\n");
  return (
    <div className="space-y-2 text-sm">
      {lines.map((line, index) => {
        if (line.startsWith("### ")) return <h3 key={index} className="font-semibold">{line.slice(4)}</h3>;
        if (line.startsWith("## ")) return <h2 key={index} className="text-base font-semibold">{line.slice(3)}</h2>;
        if (line.startsWith("# ")) return <h2 key={index} className="text-lg font-semibold">{line.slice(2)}</h2>;
        if (line.startsWith("- ")) return <p key={index} className="pl-3">• {line.slice(2)}</p>;
        if (line.startsWith("```")) return <p key={index} className="font-mono text-xs text-muted">{line}</p>;
        return <p key={index} className="whitespace-pre-wrap">{line || " "}</p>;
      })}
    </div>
  );
}
