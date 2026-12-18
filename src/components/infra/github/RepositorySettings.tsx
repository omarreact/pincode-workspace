import { useState } from "react";
import { useAdminAction } from "@/components/infra/hooks/useAdminAction";
const field="mt-2 w-full min-w-0 rounded-xl border border-[#cbded2] bg-white p-3 text-sm text-[#101714]";
const button="min-h-11 rounded-xl bg-[#0d4033] px-4 py-3 text-sm font-semibold text-white disabled:opacity-40";
const eventNames=["push","pull_request","deployment_status"] as const;
export default function RepositorySettings({ repository, enabled }: { repository: string; enabled: boolean }) {
  const {busy,error,message,run}=useAdminAction();
  const [setting,setSetting]=useState("description");
  const [description,setDescription]=useState("");
  const [toggle,setToggle]=useState(true);
  const [webhook,setWebhook]=useState("");
  const [webhookSecret,setWebhookSecret]=useState("");
  const [events,setEvents]=useState<string[]>(["push"]);
  const [secretName,setSecretName]=useState("");
  const [secretValue,setSecretValue]=useState("");
  return <section className="mt-8 min-w-0 rounded-2xl border border-[#dce9e0] bg-white p-5">
    <h2 className="text-xl font-bold">Repository settings & integrations</h2>
    <p className="mt-2 text-sm text-[#66766d]">{repository}. Changes require server-enabled provider writes and scoped GitHub permissions.</p>
    {!enabled&&<p role="status" className="mt-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">Provider writes are unavailable. <a href="/infra/settings" className="underline">Review integration configuration</a>.</p>}
    {error&&<p role="alert" className="mt-3 text-sm text-red-800">{error}</p>}
    {message&&<p role="status" className="mt-3 text-sm text-[#006f4e]">{message}</p>}
    <fieldset disabled={!enabled||busy} className="mt-5 space-y-5 disabled:opacity-60">
      <details className="rounded-xl border border-[#dce9e0] p-4"><summary className="cursor-pointer font-semibold">Update a repository setting</summary>
        <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();void run("/api/infra/github/manage-repo",{action:"settings",repository,...(setting==="description"?{description}:setting==="issues"?{hasIssues:toggle}:{hasWiki:toggle})},"Repository setting updated.");}}>
          <label className="block text-xs">Setting<select className={field} value={setting} onChange={event=>setSetting(event.target.value)}><option value="description">Description</option><option value="issues">Issues</option><option value="wiki">Wiki</option></select></label>
          {setting==="description"?<label className="block text-xs">Replacement description<textarea maxLength={300} rows={2} className={field} value={description} onChange={event=>setDescription(event.target.value)}/></label>:<label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={toggle} onChange={event=>setToggle(event.target.checked)}/>Enable {setting}</label>}
          <button className={button} type="submit">Save setting</button>
        </form>
      </details>
      <details className="rounded-xl border border-[#dce9e0] p-4"><summary className="cursor-pointer font-semibold">Add an approved webhook</summary>
        <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();void run("/api/infra/github/manage-repo",{action:"webhook",repository,url:webhook,events,secret:webhookSecret},"Webhook created.",()=>setWebhookSecret(""));}}>
          <label className="block text-xs">HTTPS destination<input type="url" required maxLength={600} className={field} value={webhook} onChange={event=>setWebhook(event.target.value)}/></label>
          <p className="text-xs text-[#66766d]">The destination hostname must be approved in CONTROL_PLANE_WEBHOOK_HOSTS.</p>
          <label className="block text-xs">Signing secret<input type="password" required minLength={16} maxLength={500} autoComplete="off" className={field} value={webhookSecret} onChange={event=>setWebhookSecret(event.target.value)}/></label>
          <fieldset className="flex flex-wrap gap-4"><legend className="mb-2 text-xs">Events</legend>{eventNames.map(name=><label key={name} className="flex items-center gap-2 text-xs"><input type="checkbox" checked={events.includes(name)} onChange={event=>setEvents(all=>event.target.checked?[...all,name]:all.filter(value=>value!==name))}/>{name}</label>)}</fieldset>
          <button className={button} type="submit" disabled={!events.length}>Create webhook</button>
        </form>
      </details>
      <details className="rounded-xl border border-[#dce9e0] p-4"><summary className="cursor-pointer font-semibold">Create or replace an Actions secret</summary>
        <form className="mt-4 space-y-3" onSubmit={event=>{event.preventDefault();void run("/api/infra/github/manage-repo",{action:"secret",repository,name:secretName,value:secretValue},"Actions secret encrypted and saved.",()=>{setSecretValue("");setSecretName("");});}}>
          <label className="block text-xs">Secret name<input className={field} required pattern="[A-Za-z_][A-Za-z0-9_]*" maxLength={100} value={secretName} onChange={event=>setSecretName(event.target.value)}/></label>
          <label className="block text-xs">New secret value<input type="password" required maxLength={16000} autoComplete="off" className={field} value={secretValue} onChange={event=>setSecretValue(event.target.value)}/></label>
          <button className={button} type="submit">Save Actions secret</button>
        </form>
      </details>
    </fieldset>
  </section>;
}
