import { useQuery, useQueryClient } from "@tanstack/react-query";
import { FolderKanban, MessageSquare, CheckSquare, RotateCcw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Page } from "@/components/ui";
import { errText, shortStamp } from "@/lib/workspace/format";
import { isAdmin } from "@/lib/workspace/pure";
import { boot, listTrash, purgeTrash, restoreTrash } from "@/server/fns";

const ICON = { project: FolderKanban, task: CheckSquare, channel: MessageSquare } as const;
const KIND = { project: "Project", task: "Task", channel: "Chat" } as const;

function daysLeft(iso: string) {
  return Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 86400000));
}

export function TrashPage() {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const list = useQuery({ queryKey: ["trash"], queryFn: () => listTrash() });
  const admin = isAdmin(session.data?.member?.role ?? "viewer");

  async function restore(id: string) {
    try {
      await restoreTrash({ data: { id } });
      toast.success("Restored.");
      await client.invalidateQueries();
    } catch (e) {
      toast.error(errText(e));
    }
  }
  async function purge(id: string) {
    if (!window.confirm("Remove this for good? It cannot be restored afterwards.")) return;
    try {
      await purgeTrash({ data: { id } });
      await client.invalidateQueries({ queryKey: ["trash"] });
    } catch (e) {
      toast.error(errText(e));
    }
  }

  const rows = list.data ?? [];
  return (
    <Page title="Deleted items" lede={admin ? "Deleted projects, tasks and chats stay here for 30 days. Files have their own trash on the Files page." : "Things you deleted stay here for 30 days. Files have their own trash on the Files page."}>
      {list.isError ? <p className="text-sm text-danger">{errText(list.error)}</p> : null}
      {!list.isPending && rows.length === 0 ? <Empty title="Nothing deleted" body="Deleted projects, tasks and chats will show up here." /> : null}
      <div className="space-y-2">
        {rows.map((r) => {
          const Icon = ICON[r.kind as keyof typeof ICON] ?? Trash2;
          return (
            <Card key={r.id} className="flex flex-wrap items-center gap-3 p-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink"><Icon className="size-5" /></span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{r.label || "Untitled"}</p>
                <p className="text-xs text-muted">{KIND[r.kind as keyof typeof KIND] ?? r.kind} · deleted {shortStamp(r.deletedAt)}{admin && r.by ? ` by ${r.by}` : ""}</p>
              </div>
              <Badge tone="neutral">{daysLeft(r.expiresAt)} days left</Badge>
              <Button variant="outline" onClick={() => void restore(r.id)}><RotateCcw className="size-4" /> Restore</Button>
              {admin ? <Button variant="ghost" className="text-danger" onClick={() => void purge(r.id)}>Remove</Button> : null}
            </Card>
          );
        })}
      </div>
    </Page>
  );
}
