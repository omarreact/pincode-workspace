import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useState } from "react";
import { toast } from "sonner";
import { Badge, Button, Card, Empty, Field, Input, Page, Select } from "@/components/ui";
import { isAdmin } from "@/lib/workspace/pure";
import { errText, minutesLabel, ROLE_LABEL, ROLES, shortStamp } from "@/lib/workspace/format";
import { boot, inviteMember, issuePasswordReset, listDepartments, listInvites, listMembers, loadActivity, loadNotifications, loadWorkload, readAllNotifications, readNotification, renameDepartment, revokeInvite, updateMe, updateMember } from "@/server/fns";

export function TeamPage({ tab }: { tab?: string }) {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers() });
  const departments = useQuery({ queryKey: ["departments"], queryFn: () => listDepartments(), enabled: tab === "departments" });
  const workload = useQuery({ queryKey: ["workload"], queryFn: () => loadWorkload(), enabled: tab === "workload" });
  const admin = isAdmin(session.data?.member?.role ?? "");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("developer");
  const [name, setName] = useState("");
  const invites = useQuery({ queryKey: ["invites"], queryFn: () => listInvites(), enabled: admin });

  return (
    <Page title={tab === "departments" ? "Departments" : tab === "workload" ? "Workload" : "Team"} lede="People who can sign in. Permissions are enforced on the server, not only in this list.">
      {tab === "workload" ? (
        <div className="space-y-2">
          {(workload.data ?? []).map((row) => (
            <Card key={row.userId} className="flex items-center justify-between">
              <div>
                <p className="font-medium">{row.name}</p>
                <p className="text-xs text-muted">{ROLE_LABEL[row.role] ?? row.role} · {row.department}</p>
              </div>
              <p className="text-sm">{row.openTasks} open · {minutesLabel(row.minutesWeek)} this week</p>
            </Card>
          ))}
        </div>
      ) : tab === "departments" ? (
        <div className="space-y-3">
          {(departments.data ?? []).map((row) => (
            <Card key={row.department} className="flex flex-wrap items-center justify-between gap-2">
              <p>{row.department} · {row.members}</p>
              {admin ? <Rename from={row.department} onDone={() => client.invalidateQueries({ queryKey: ["departments"] })} /> : null}
            </Card>
          ))}
        </div>
      ) : (
        <>
          {admin ? (
            <Card>
              <form className="grid gap-2 md:grid-cols-4" onSubmit={async (event) => {
                event.preventDefault();
                try {
                  await inviteMember({ data: { email, role, name } });
                  setEmail("");
                  setName("");
                  toast.success("Invite recorded. They join with that role when they sign up with this email.");
                  await client.invalidateQueries({ queryKey: ["invites"] });
                } catch (error) {
                  toast.error(errText(error));
                }
              }}>
                <Input value={name} onChange={(event) => setName(event.target.value)} placeholder="Name" />
                <Input type="email" value={email} onChange={(event) => setEmail(event.target.value)} placeholder="Email" required />
                <Select value={role} onChange={(event) => setRole(event.target.value)}>{ROLES.map((item) => <option key={item} value={item}>{ROLE_LABEL[item]}</option>)}</Select>
                <Button type="submit">Invite</Button>
              </form>
              <div className="mt-3 space-y-1">
                {(invites.data ?? []).map((invite) => (
                  <div key={invite.id} className="flex items-center justify-between text-sm">
                    <span>{invite.email} · {ROLE_LABEL[invite.role] ?? invite.role}</span>
                    <button className="text-xs text-danger" onClick={async () => { await revokeInvite({ data: { id: invite.id } }); await client.invalidateQueries({ queryKey: ["invites"] }); }}>Revoke</button>
                  </div>
                ))}
              </div>
            </Card>
          ) : null}
          <div className="grid gap-2">
            {(members.data ?? []).map((member) => (
              <Link key={member.userId} to="/team/$id" params={{ id: member.userId }} className="flex items-center justify-between rounded-md border border-line bg-surface px-3 py-3">
                <span>
                  <span className="block font-medium">{member.name}</span>
                  <span className="text-xs text-muted">{member.email} · {member.jobTitle || "No title"} · {member.department}</span>
                </span>
                <span className="text-right text-xs"><Badge tone={member.status === "active" ? "ok" : "warn"}>{member.status}</Badge><span className="mt-1 block text-muted">{ROLE_LABEL[member.role] ?? member.role}</span></span>
              </Link>
            ))}
          </div>
        </>
      )}
    </Page>
  );
}

function Rename({ from, onDone }: { from: string; onDone: () => void }) {
  const [to, setTo] = useState(from);
  return (
    <form className="flex gap-2" onSubmit={async (event) => {
      event.preventDefault();
      await renameDepartment({ data: { from, to } });
      onDone();
    }}>
      <Input value={to} onChange={(event) => setTo(event.target.value)} />
      <Button type="submit" variant="outline">Rename</Button>
    </form>
  );
}

export function PersonPage({ id }: { id: string }) {
  const client = useQueryClient();
  const session = useQuery({ queryKey: ["boot"], queryFn: () => boot() });
  const members = useQuery({ queryKey: ["members"], queryFn: () => listMembers() });
  const person = (members.data ?? []).find((member) => member.userId === id);
  const self = session.data?.member?.userId === id;
  const admin = isAdmin(session.data?.member?.role ?? "");
  if (!person) return members.isPending ? <div className="h-24 animate-pulse rounded-md bg-surface-2" /> : <Empty title="Member not found" body="They may have been removed." />;

  return (
    <Page title={person.name} lede={`${person.email} · last active ${shortStamp(person.lastActiveAt)}`}>
      <Card>
        {self ? (
          <form className="grid gap-3 md:grid-cols-2" onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            await updateMe({ data: {
              name: String(form.get("name") ?? ""),
              jobTitle: String(form.get("job") ?? ""),
              department: String(form.get("department") ?? ""),
              notifyTasks: form.get("tasks") === "on",
              notifyMentions: form.get("mentions") === "on",
              notifyFiles: form.get("files") === "on",
            } });
            toast.success("Profile saved.");
            await client.invalidateQueries();
          }}>
            <Field label="Name"><Input name="name" defaultValue={person.name} /></Field>
            <Field label="Job title"><Input name="job" defaultValue={person.jobTitle} /></Field>
            <Field label="Department"><Input name="department" defaultValue={person.department} /></Field>
            <div className="space-y-2 text-sm">
              <label className="flex gap-2"><input type="checkbox" name="tasks" defaultChecked={person.notifyTasks} /> Task notifications</label>
              <label className="flex gap-2"><input type="checkbox" name="mentions" defaultChecked={person.notifyMentions} /> Mention notifications</label>
              <label className="flex gap-2"><input type="checkbox" name="files" defaultChecked={person.notifyFiles} /> File notifications</label>
            </div>
            <Button type="submit">Save profile</Button>
          </form>
        ) : admin ? (
          <form className="grid gap-3 md:grid-cols-2" onSubmit={async (event) => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            try {
              await updateMember({ data: { userId: id, name: String(form.get("name")), jobTitle: String(form.get("job")), department: String(form.get("department")), role: String(form.get("role")), status: String(form.get("status")) } });
              toast.success("Member updated.");
              await client.invalidateQueries();
            } catch (error) {
              toast.error(errText(error));
            }
          }}>
            <Field label="Name"><Input name="name" defaultValue={person.name} /></Field>
            <Field label="Job title"><Input name="job" defaultValue={person.jobTitle} /></Field>
            <Field label="Department"><Input name="department" defaultValue={person.department} /></Field>
            <Field label="Role"><Select name="role" defaultValue={person.role}>{ROLES.map((item) => <option key={item} value={item}>{ROLE_LABEL[item]}</option>)}</Select></Field>
            <Field label="Status">
              <Select name="status" defaultValue={person.status}>
                <option value="active">Active</option>
                <option value="pending">Pending</option>
                <option value="suspended">Suspended</option>
              </Select>
            </Field>
            <div className="flex flex-wrap gap-2">
              <Button type="submit">Save member</Button>
              <Button type="button" variant="outline" onClick={async () => {
                try {
                  const issued = await issuePasswordReset({ data: { userId: id } });
                  toast.success(`Reset code: ${issued.token}`);
                } catch (error) {
                  toast.error(errText(error));
                }
              }}>Issue password reset</Button>
            </div>
          </form>
        ) : (
          <p className="text-sm text-muted">{ROLE_LABEL[person.role]} in {person.department}. {person.jobTitle}</p>
        )}
      </Card>
    </Page>
  );
}

export function NotificationsPage() {
  const client = useQueryClient();
  const notes = useQuery({ queryKey: ["notes"], queryFn: () => loadNotifications() });
  return (
    <Page title="Notifications" lede="Assignments, mentions, deadlines, and shares." actions={<Button variant="outline" onClick={async () => { await readAllNotifications(); await client.invalidateQueries(); }}>Mark all read</Button>}>
      {(notes.data ?? []).length === 0 ? <Empty title="You are caught up" body="New assignments and mentions will land here." /> : (
        <div className="space-y-2">
          {(notes.data ?? []).map((note) => (
            <button key={note.id} className={`block w-full rounded-md border border-line px-3 py-3 text-left ${note.readAt ? "bg-surface text-muted" : "bg-surface"}`} onClick={async () => {
              await readNotification({ data: { id: note.id } });
              if (note.href) window.location.assign(note.href);
              await client.invalidateQueries();
            }}>
              <span className="block text-sm font-medium">{note.title}</span>
              <span className="text-xs text-muted">{note.body} · {shortStamp(note.createdAt)}</span>
            </button>
          ))}
        </div>
      )}
    </Page>
  );
}

export function ActivityPage() {
  const feed = useQuery({ queryKey: ["activity"], queryFn: () => loadActivity() });
  return (
    <Page title="Activity" lede="What changed across projects you can see.">
      {(feed.data ?? []).length === 0 ? <Empty title="No activity yet" body="Creating a project or task writes the first entry." /> : (
        <Card>
          {(feed.data ?? []).map((item) => (
            <p key={item.id} className="border-t border-line py-2 text-sm first:border-0"><span className="font-medium">{item.actor}</span> {item.detail || item.action} <span className="text-xs text-muted">{shortStamp(item.createdAt)}</span></p>
          ))}
        </Card>
      )}
    </Page>
  );
}
