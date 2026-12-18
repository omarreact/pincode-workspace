import { useEffect, useState } from "react";
import { Activity } from "lucide-react";
import type { MonitoringSummary } from "@/lib/infra/monitoring";

/** Overview stat card. Replaces the admin app's hard-coded "Not connected" label with real Vercel data. */
export default function LiveMonitoring() {
  const [summary, setSummary] = useState<MonitoringSummary | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const response = await fetch("/api/infra/monitoring", { cache: "no-store", credentials: "same-origin" });
        const data = (await response.json()) as MonitoringSummary & { error?: string };
        if (!response.ok) throw new Error(data.error || "Monitoring could not load");
        if (!cancelled) setSummary(data);
      } catch (cause) {
        if (!cancelled) setError(cause instanceof Error ? cause.message : "Monitoring could not load");
      }
    })();
    return () => { cancelled = true; };
  }, []);
  let value = "Checking…";
  let detail = "Reading deployment status from Vercel";
  let pending = true;
  if (error) { value = "Unavailable"; detail = error; }
  else if (summary && !summary.connected) { value = "Not connected"; detail = summary.reason; }
  else if (summary && summary.connected) {
    pending = summary.failing > 0;
    value = summary.failing ? `${summary.failing} failing` : `${summary.ready} live`;
    detail = `${summary.projects} Vercel projects · ${summary.ready} ready${summary.building ? ` · ${summary.building} building` : ""}${summary.failing ? ` · failing: ${summary.failingNames.join(", ")}` : ""}`;
  }
  return <div className="stat" aria-live="polite">
    <div className="statLabel"><Activity size={17}/> Live monitoring</div>
    <strong className={pending ? "pending" : undefined}>{value}</strong>
    <span>{detail}</span>
  </div>;
}
