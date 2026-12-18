import { AlertCircle, CheckCircle2, ExternalLink } from "lucide-react";

type Props = { firebaseServer: boolean; firebaseClient: boolean; writesEnabled: boolean };
export default function SetupNotice({ firebaseServer, firebaseClient, writesEnabled }: Props) {
  return (
    <section className="mt-8 rounded-2xl border border-amber-500/30 bg-[#171f1a] p-6 text-slate-100">
      <div className="flex items-start gap-3">
        <AlertCircle className="mt-1 shrink-0 text-amber-300" size={22} />
        <div>
          <h2 className="text-xl font-semibold">Agency OS configuration required</h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Your existing GitHub-admin dashboard is operational. Team accounts, Firestore collaboration,
            and agency project provisioning remain unavailable until Firebase is connected and
            Firestore security rules are deployed. No permission checks are bypassed.
          </p>
        </div>
      </div>
      <div className="mt-5 space-y-2 text-sm">
        {[
          ["Firebase Admin server credentials", firebaseServer],
          ["Firebase browser/Auth configuration", firebaseClient],
          ["Provisioning write authorization", writesEnabled],
        ].map(([name, ready]) => (
          <div key={String(name)} className="flex items-center gap-2">
            {ready ? <CheckCircle2 size={16} className="text-emerald-400" /> :
              <AlertCircle size={16} className="text-amber-300" />}
            <span>{name} — {ready ? "configured" : "pending"}</span>
          </div>
        ))}
      </div>
      <a href="https://github.com/omarreact/Admin_Pincode_Projects/blob/main/AGENCY_OS.md"
        target="_blank" rel="noreferrer"
        className="mt-6 inline-flex items-center gap-2 text-sm text-emerald-300 underline">
        Open deployment configuration guide <ExternalLink size={14}/>
      </a>
    </section>
  );
}
