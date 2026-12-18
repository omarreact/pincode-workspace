import { useState } from "react";
import { useAdminAction } from "@/components/infra/hooks/useAdminAction";
import { postJson } from "@/lib/infra/client-api";

type Env = { id: string; key: string; target: string[]; type?: string };
type Props = {
  projectId: string;
  envs: Env[];
  domains: { name: string; verified: boolean }[];
  deployments: { id?: string; state?: string }[];
  onRefresh: () => Promise<void>;
};
const field = "mt-2 w-full min-w-0 rounded-xl border border-[#39664b] bg-[#101714] p-3 text-sm text-white";
const button = "min-h-11 rounded-xl border border-[#39664b] bg-[#18382a] px-4 py-3 text-sm font-semibold text-[#d9f8e7] disabled:opacity-40";

export default function VercelActions({ projectId, envs, domains, deployments, onRefresh }: Props) {
  const { busy, error, message, run } = useAdminAction();
  const [envId, setEnvId] = useState("");
  const [envAction, setEnvAction] = useState("update");
  const [secret, setSecret] = useState("");
  const [target, setTarget] = useState("preview");
  const [confirmation, setConfirmation] = useState("");
  const [domain, setDomain] = useState("");
  const [domainResult, setDomainResult] = useState<unknown>(null);
  const [domainBusy, setDomainBusy] = useState(false);
  const [domainError, setDomainError] = useState("");
  const [pauseAction, setPauseAction] = useState("pause");
  const [pauseConfirmation, setPauseConfirmation] = useState("");
  const [deploymentId, setDeploymentId] = useState("");
  const [cancelConfirmation, setCancelConfirmation] = useState("");
  const selectedEnv = envs.find(env => env.id === envId);
  async function changeDomain(action: "add-domain" | "verify-domain", value: string) {
    if (domainBusy) return;
    setDomainBusy(true); setDomainError(""); setDomainResult(null);
    try {
      const result = await postJson(`/api/infra/vercel/${action}`, { projectId, domain: value.trim().toLowerCase() });
      setDomainResult(result);
      await onRefresh();
    } catch (cause) { setDomainError(cause instanceof Error ? cause.message : "Domain operation failed"); }
    finally { setDomainBusy(false); }
  }
  return <section aria-label="Vercel project actions" className="min-w-0 space-y-5 rounded-2xl border border-[#2e6045] bg-[#16291f] p-5 text-white">
    <h3 className="text-lg font-bold">Manage project configuration</h3>
    {error && <p role="alert" className="rounded-lg bg-red-950/40 p-3 text-sm text-red-200">{error}</p>}
    {message && <p role="status" className="rounded-lg bg-emerald-950/40 p-3 text-sm text-emerald-200">{message}</p>}
    <details open className="rounded-xl border border-[#39664b] p-4">
      <summary className="cursor-pointer font-semibold">Domains & DNS verification</summary>
      <form className="mt-4 space-y-3" onSubmit={event => { event.preventDefault(); void changeDomain("add-domain", domain); }}>
        <label className="block text-xs">New domain<input className={field} required value={domain} placeholder="site.example.com" maxLength={253} onChange={event => setDomain(event.target.value)}/></label>
        <button className={button} disabled={domainBusy} type="submit">Add domain</button>
      </form>
      <div className="mt-3 space-y-2">{domains.filter(item => !item.verified).map(item => <button key={item.name} className={button + " mr-2 break-all text-left"} disabled={domainBusy} onClick={() => void changeDomain("verify-domain", item.name)}>Verify {item.name}</button>)}</div>
      {domainError && <p role="alert" className="mt-3 text-sm text-red-200">{domainError}</p>}
      {domainResult !== null && <div role="status" className="mt-3"><p className="text-xs text-[#b5d0c0]">Provider verification result. Add any returned DNS challenge at your DNS provider, then verify again.</p><pre className="mt-2 max-h-60 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-[#101714] p-3 text-xs">{JSON.stringify(domainResult, null, 2)}</pre></div>}
    </details>
    <details className="rounded-xl border border-[#39664b] p-4">
      <summary className="cursor-pointer font-semibold">Update or remove an environment variable</summary>
      <form className="mt-4 space-y-3" onSubmit={event => {
        event.preventDefault();
        if (!selectedEnv || confirmation !== selectedEnv.key) return;
        void run("/api/infra/vercel/manage-env", { action: envAction, projectId, envId,
          ...(envAction === "update" ? { env: { key: selectedEnv.key, value: secret, type: target === "development" ? "encrypted" : "sensitive", target: [target] } } : {}),
        }, "Environment variable changed. Redeploy to apply the change.", async () => { setSecret(""); setConfirmation(""); await onRefresh(); });
      }}>
        <label className="block text-xs">Variable<select required className={field} value={envId} onChange={event => { const env = envs.find(item => item.id === event.target.value); setEnvId(event.target.value); setSecret(""); setConfirmation(""); setTarget(env?.target[0] || "preview"); }}><option value="">Choose a variable</option>{envs.map(env => <option key={env.id} value={env.id}>{env.key} ({env.target.join(", ")})</option>)}</select></label>
        <label className="block text-xs">Action<select className={field} value={envAction} onChange={event => { setEnvAction(event.target.value); setConfirmation(""); }}><option value="update">Replace value and target</option><option value="delete">Remove variable</option></select></label>
        {envAction === "update" && <><label className="block text-xs">Replacement value<input type="password" autoComplete="off" className={field} required value={secret} maxLength={16000} onChange={event => setSecret(event.target.value)}/></label><label className="block text-xs">Replacement target<select className={field} value={target} onChange={event => setTarget(event.target.value)}><option value="preview">Preview</option><option value="production">Production</option><option value="development">Development</option></select></label><p className="text-xs text-amber-200">This replaces the variable’s value and its full target list with the selected target.</p></>}
        <label className="block text-xs">Type the variable name to confirm<input className={field} value={confirmation} onChange={event => setConfirmation(event.target.value)} autoComplete="off"/></label>
        <button className={button} disabled={busy || !selectedEnv || confirmation !== selectedEnv.key} type="submit">{envAction === "delete" ? "Remove variable" : "Update variable"}</button>
      </form>
    </details>
    <details className="rounded-xl border border-[#39664b] p-4">
      <summary className="cursor-pointer font-semibold">Cancel a queued or building deployment</summary>
      <form className="mt-4 space-y-3" onSubmit={event => { event.preventDefault(); void run("/api/infra/vercel/cancel-deployment", { deploymentId, confirmation: cancelConfirmation }, "Cancellation requested. Check the deployment status.", async () => { setCancelConfirmation(""); await onRefresh(); }); }}>
        <label className="block text-xs">Deployment<select required className={field} value={deploymentId} onChange={event => setDeploymentId(event.target.value)}><option value="">Select a deployment</option>{deployments.filter(item => item.id && ["QUEUED", "BUILDING", "INITIALIZING"].includes(item.state || "")).map(item => <option key={item.id} value={item.id}>{item.id} · {item.state}</option>)}</select></label>
        <label className="block text-xs">Type CANCEL to confirm<input className={field} value={cancelConfirmation} onChange={event => setCancelConfirmation(event.target.value)}/></label>
        <button type="submit" className={button} disabled={busy || !deploymentId || cancelConfirmation !== "CANCEL"}>Cancel deployment</button>
      </form>
    </details>
    <details className="rounded-xl border border-amber-700/50 p-4">
      <summary className="cursor-pointer font-semibold text-amber-200">Pause or resume hosting</summary>
      <p className="mt-3 text-xs text-amber-100">Pausing interrupts service for this project. The admin portal protects its own hosting project.</p>
      <form className="mt-4 space-y-3" onSubmit={event => { event.preventDefault(); void run("/api/infra/vercel/pause-project", { projectId, action: pauseAction, confirmation: pauseConfirmation }, `Project ${pauseAction} request completed.`, () => { setPauseConfirmation(""); }); }}>
        <label className="block text-xs">Hosting action<select className={field} value={pauseAction} onChange={event => { setPauseAction(event.target.value); setPauseConfirmation(""); }}><option value="pause">Pause</option><option value="resume">Resume</option></select></label>
        <label className="block text-xs">Type I UNDERSTAND to confirm<input className={field} value={pauseConfirmation} onChange={event => setPauseConfirmation(event.target.value)}/></label>
        <button type="submit" className={button} disabled={busy || pauseConfirmation !== "I UNDERSTAND"}>{pauseAction === "pause" ? "Pause hosting" : "Resume hosting"}</button>
      </form>
    </details>
  </section>;
}
