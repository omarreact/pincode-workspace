import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Field, HealthPill, Input, Page, statusTone, Textarea } from "@/components/ui";
import { useUi } from "@/lib/workspace/ui-store";
import { canManageProjects, isAdmin } from "@/lib/workspace/pure";
import { errText, labelOf, PRIORITY_LABEL, PROJECT_STATUS_LABEL, shortDate } from "@/lib/workspace/format";
import { boot, clearSamples, createFromTemplate, deleteTemplate, loadProjects, loadTemplates, saveTemplate } from "@/server/fns";

export function Projects({ status, view }: { status?: string; view?: string }) {
  const client = useQueryClient();
  const ui = useUi();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const role = session.data?.member?.role ?? "viewer";
  const projects = useQuery({ queryKey: ["projects", status ?? "all"], queryFn: () => loadProjects({ data: { status } }) });
  const templates = useQuery({ queryKey: ["templates"], queryFn: () => loadTemplates(), enabled: view === "templates" });
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [outline, setOutline] = useState("");
  const [category, setCategory] = useState("Web");

  async function addTemplate(event: React.FormEvent) {
    event.preventDefault();
    try {
      await saveTemplate({ data: { name, description, category, taskOutline: outline } });
      setName("");
      setDescription("");
      setOutline("");
      toast.success("Template saved.");
      await client.invalidateQueries({ queryKey: ["templates"] });
    } catch (error) {
      toast.error(errText(error));
    }
  }

  return (
    <Page
      title={view === "templates" ? "Project templates" : status ? `${labelOf(PROJECT_STATUS_LABEL, status)} projects` : "All projects"}
      lede="Projects you are allowed to see. Progress is calculated from real tasks."
      actions={canManageProjects(role) && view !== "templates" ? <Button onClick={() => ui.open("project")}>New project</Button> : null}
    >
      {view === "templates" ? (
        <div className="space-y-4">
          {canManageProjects(role) ? (
            <Card>
              <form className="grid gap-3" onSubmit={addTemplate}>
                <Field label="Template name"><Input value={name} onChange={(event) => setName(event.target.value)} required /></Field>
                <Field label="Description"><Textarea value={description} onChange={(event) => setDescription(event.target.value)} /></Field>
                <Field label="Starter tasks, one per line"><Textarea value={outline} onChange={(event) => setOutline(event.target.value)} /></Field>
                <Field label="Category"><Input value={category} onChange={(event) => setCategory(event.target.value)} /></Field>
                <Button type="submit">Save template</Button>
              </form>
            </Card>
          ) : null}
          {(templates.data ?? []).length === 0 ? <Empty title="No templates" body="Save a template when a project shape should be reused." /> : (
            <div className="grid gap-3 md:grid-cols-2">
              {(templates.data ?? []).map((template) => (
                <Card key={template.id}>
                  <h2 className="font-semibold">{template.name}</h2>
                  <p className="mt-1 text-sm text-muted">{template.description || template.category}</p>
                  <div className="mt-3 flex gap-2">
                    {canManageProjects(role) ? (
                      <Button onClick={async () => {
                        try {
                          const created = await createFromTemplate({ data: { templateId: template.id } });
                          toast.success("Project created from template.");
                          await client.invalidateQueries();
                          return created;
                        } catch (error) {
                          toast.error(errText(error));
                        }
                      }}>Use template</Button>
                    ) : null}
                    {isAdmin(role) ? (
                      <Button variant="outline" onClick={async () => {
                        await deleteTemplate({ data: { id: template.id } });
                        await client.invalidateQueries({ queryKey: ["templates"] });
                      }}>Delete</Button>
                    ) : null}
                  </div>
                </Card>
              ))}
            </div>
          )}
          {isAdmin(role) ? (
            <Card>
              <h2 className="font-semibold">Sample project names</h2>
              <p className="mt-1 text-sm text-muted">These are labeled samples only. They do not invent tasks, people, or progress. You can remove them at any time.</p>
              <div className="mt-3 flex gap-2">
                <Button variant="outline" onClick={async () => {
                  try {
                    const { loadSamples } = await import("@/server/fns");
                    await loadSamples();
                    toast.success("Sample projects loaded.");
                    await client.invalidateQueries();
                  } catch (error) {
                    toast.error(errText(error));
                  }
                }}>Load samples</Button>
                <Button variant="ghost" onClick={async () => {
                  try {
                    await clearSamples();
                    toast.success("Sample projects removed.");
                    await client.invalidateQueries();
                  } catch (error) {
                    toast.error(errText(error));
                  }
                }}>Remove samples</Button>
              </div>
            </Card>
          ) : null}
        </div>
      ) : (projects.data ?? []).length === 0 ? (
        <Empty title="No projects in this view" body="Create a project, or load the labeled sample names if you are an administrator." action={canManageProjects(role) ? <Button onClick={() => ui.open("project")}>Create project</Button> : null} />
      ) : (
        <div className="grid gap-3 md:grid-cols-2">
          {(projects.data ?? []).map((project) => (
            <Link key={project.id} to="/projects/$id" params={{ id: project.id }} className="glass rounded-3xl p-5 hover:border-accent">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-mono text-xs text-muted">{project.code}</p>
                  <h2 className="text-lg font-semibold">{project.name}</h2>
                </div>
                <div className="flex flex-col items-end gap-1"><Badge tone={statusTone(project.status)}>{labelOf(PROJECT_STATUS_LABEL, project.status)}</Badge><HealthPill health={project.health} /></div>
              </div>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{project.description || "No description yet."}</p>
              {project.isSample ? <p className="mt-2 text-xs text-warn">Sample record. Not an operational project.</p> : null}
              <div className="mt-3 h-1.5 rounded-full bg-surface-2">
                <div className="h-1.5 rounded-full bg-accent" style={{ width: `${project.taskTotal ? Math.round((project.taskDone / project.taskTotal) * 100) : 0}%` }} />
              </div>
              <p className="mt-2 text-xs text-muted">
                {labelOf(PRIORITY_LABEL, project.priority)} · {project.taskDone}/{project.taskTotal} tasks
                {project.overdue ? ` · ${project.overdue} overdue` : ""} · due {shortDate(project.targetDate)}
              </p>
            </Link>
          ))}
        </div>
      )}
    </Page>
  );
}
