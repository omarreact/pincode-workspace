import { useEffect, useState } from "react";
import { PINCODE_BRAND } from "@/server/infra/brand/pincode";
import type { GBPAction } from "@/server/infra/google-business/content";

type Status = {
  connected: boolean;
  writesEnabled: boolean;
  reason?: string;
  location?: Record<string, unknown>;
};
type Field = "websiteUri" | "phoneNumbers" | "regularHours" | "storefrontAddress";
const examples = [
  { title: "Business support", text: "ব্যবসার পরিস্থিতি নিয়ে চিন্তিত? আপনার ব্যবসাকে সফল করতে PINCODE IT আছে আপনার পাশে। Website Design, Software Development এবং IT Consulting সেবার জন্য যোগাযোগ করুন।" },
  { title: "Slow website", text: "স্লো ওয়েবসাইট নিয়ে চিন্তিত? PINCODE IT-এর Website Development এবং Technical Support সেবা সম্পর্কে জানুন।" },
  { title: "Website security", text: "ওয়েবসাইটের নিরাপত্তা নিয়ে চিন্তিত? আপনার ওয়েবসাইটের নিরাপত্তা ও রক্ষণাবেক্ষণ নিয়ে পরামর্শের জন্য আমাদের সাথে যোগাযোগ করুন।" },
  { title: "E-commerce", text: "ই-কমার্স ওয়েবসাইট তৈরি করতে চান? PINCODE IT-এর কাস্টম Website Design ও Application Development সেবা দেখুন।" },
];
const selectableFields: { key: Field; label: string }[] = [
  { key: "websiteUri", label: "Website" },
  { key: "phoneNumbers", label: "Phone" },
  { key: "regularHours", label: "Business hours" },
  { key: "storefrontAddress", label: "Physical address (review carefully)" },
];

async function send(path: string, body: object) {
  const response = await fetch(path, {
    method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await response.json() as Record<string, unknown>;
  if (!response.ok) throw new Error(typeof data.error === "string" ? data.error : "Request failed");
  return data;
}

export default function GoogleBusinessConsole() {
  const [status, setStatus] = useState<Status | null>(null);
  const [statusLoading, setStatusLoading] = useState(true);
  const [caption, setCaption] = useState(examples[0].text);
  const [action, setAction] = useState<GBPAction>("LEARN_MORE");
  const [url, setUrl] = useState<string>(PINCODE_BRAND.website);
  const [imageUrl, setImageUrl] = useState("");
  const [fields, setFields] = useState<Field[]>(["websiteUri", "phoneNumbers", "regularHours"]);
  const [preview, setPreview] = useState<Record<string, unknown> | null>(null);
  const [editPreview, setEditPreview] = useState<Record<string, unknown> | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function loadStatus() {
    setStatusLoading(true);
    try {
      const res = await fetch("/api/infra/google-business/status", { credentials: "same-origin", cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cannot check connection");
      setStatus(data as Status);
    } catch (err) {
      setStatus({ connected: false, writesEnabled: false, reason: err instanceof Error ? err.message : "Connection unavailable" });
    } finally { setStatusLoading(false); }
  }
  useEffect(() => { void loadStatus(); }, []);

  async function perform(callback: () => Promise<void>) {
    if (busy) return;
    setBusy(true); setMessage(""); setError("");
    try { await callback(); }
    catch (cause) { setError(cause instanceof Error ? cause.message : "Operation failed."); }
    finally { setBusy(false); }
  }
  const draft = { caption, action, url: action === "CALL" ? undefined : url, imageUrl: imageUrl || undefined };

  return <div className="mx-auto max-w-7xl min-w-0 p-4 text-[#101714] sm:p-6 lg:p-10">
    <div className="flex flex-wrap items-center justify-between gap-5">
      <div>
        <p className="text-xs font-bold tracking-[.2em] text-[#32885d]">PINCODE IT / MARKETING OPERATIONS</p>
        <h1 className="mt-3 text-3xl font-black tracking-tight sm:text-4xl">Google Business Profile</h1>
        <p className="mt-2 max-w-3xl text-sm text-[#607369]">Create Google-compatible post previews and review business information before any external change. AI-assisted writing is optional; no AI output publishes automatically.</p>
      </div>
      <img src={PINCODE_BRAND.logo} alt="PINCODE IT brand icon" width={88} height={88} className="rounded-2xl bg-white p-2"/>
    </div>

    <div className="mt-8 grid gap-4 md:grid-cols-3">
      <section className="rounded-2xl border border-[#dce9e0] bg-white p-5 shadow-sm md:col-span-2">
        <h2 className="text-lg font-bold">Official business details supplied for review</h2>
        <p className="mt-3 text-sm text-[#51675b]"><strong>{PINCODE_BRAND.name}</strong> · {PINCODE_BRAND.tagline}</p>
        <p className="mt-3 text-sm leading-6 text-[#51675b]">{PINCODE_BRAND.description}</p>
        <p className="mt-3 text-sm text-[#51675b]"><strong>Address:</strong> {PINCODE_BRAND.address}</p>
        <p className="mt-2 text-sm text-[#51675b]"><strong>Contact:</strong> {PINCODE_BRAND.phone} · <a className="underline" href={PINCODE_BRAND.website} target="_blank" rel="noopener noreferrer">Website</a></p>
        <p className="mt-2 text-sm text-[#51675b]"><strong>Opening hours:</strong> Monday–Thursday, 9:00 AM–5:00 PM (Bangladesh)</p>
        <p className="mt-3 text-xs text-[#66796e]">These details were supplied by the business owner. Compare against the existing Google listing before updating it.</p>
      </section>
      <section className="rounded-2xl border border-[#dce9e0] bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">Live connection</h2>
        <p aria-live="polite" className="mt-3 text-sm font-semibold text-[#266b46]">
          {statusLoading ? "Checking authorization…" : status?.connected ? "Google connection verified" : "Preview-only / disconnected"}
        </p>
        <p className="mt-3 text-xs text-[#607369]">{status?.connected ? status.writesEnabled ? "Approved publishing switch is enabled." : "Connected, but external writes are disabled." : status?.reason || "No live Google listing verification yet."}</p>
        <div className="mt-4 flex flex-wrap gap-2">
          <a href="/api/infra/google-business/oauth/start" className="rounded-lg bg-[#32885d] px-3 py-2 text-xs font-bold text-white">Connect Google</a>
          <button onClick={() => void loadStatus()} type="button" className="rounded-lg border border-[#b8d3c3] px-3 py-2 text-xs font-bold">Recheck</button>
        </div>
        <a href={PINCODE_BRAND.googleProfileReference} target="_blank" rel="noopener noreferrer" className="mt-4 block text-xs font-semibold text-[#32885d] underline">Open provided Google profile reference ↗</a>
      </section>
    </div>
    <div className="mt-6 grid gap-6 lg:grid-cols-2">
      <section className="min-w-0 rounded-2xl border border-[#dce9e0] bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-xl font-bold">Local Post formatter</h2>
        <p className="mt-2 text-sm text-[#607369]">Removes unsupported Markdown and prepares a standard Business Profile update. Publish only after checking the content and rights to the image.</p>
        <label className="mt-5 block text-sm font-semibold" htmlFor="gbp-example">Campaign reference</label>
        <select id="gbp-example" defaultValue="0" onChange={event => { const row = examples[Number(event.target.value)]; setCaption(row.text); setPreview(null); }} className="mt-2 w-full rounded-xl border border-[#cfded3] p-3 text-sm">
          {examples.map((row, i) => <option key={row.title} value={i}>{row.title}</option>)}
        </select>
        <label className="mt-4 block text-sm font-semibold" htmlFor="gbp-caption">Caption</label>
        <textarea id="gbp-caption" rows={7} maxLength={3500} value={caption} onChange={e => setCaption(e.target.value)}
          className="mt-2 w-full rounded-xl border border-[#cfded3] p-3 text-sm" placeholder="Write a Business Profile update…"/>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div><label className="block text-sm font-semibold" htmlFor="gbp-action">Call to action</label>
            <select id="gbp-action" value={action} onChange={e => setAction(e.target.value as GBPAction)} className="mt-2 w-full rounded-xl border border-[#cfded3] p-3 text-sm">
              {["LEARN_MORE","BOOK","ORDER","SHOP","SIGN_UP","CALL"].map(x => <option key={x} value={x}>{x.replace("_", " ")}</option>)}
            </select></div>
          <div><label className="block text-sm font-semibold" htmlFor="gbp-url">CTA link</label>
            <input id="gbp-url" type="url" value={url} disabled={action === "CALL"} onChange={e => setUrl(e.target.value)} className="mt-2 w-full rounded-xl border border-[#cfded3] p-3 text-sm disabled:opacity-40"/></div>
        </div>
        <label className="mt-4 block text-sm font-semibold" htmlFor="gbp-image">Public HTTPS image URL (optional)</label>
        <input id="gbp-image" type="url" value={imageUrl} onChange={e => setImageUrl(e.target.value)}
          className="mt-2 w-full rounded-xl border border-[#cfded3] p-3 text-sm" placeholder="Upload an approved campaign image to media storage first"/>
        <p className="mt-2 text-xs text-[#66796e]">The supplied campaign JPGs must be hosted at stable public HTTPS URLs before Google can import them. The local admin preview does not upload images.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button disabled={busy} onClick={() => void perform(async () => {
            const result = await send("/api/infra/google-business/ai-format", { caption });
            if (typeof result.caption !== "string") throw new Error("Invalid formatting response");
            setCaption(result.caption);
            setPreview(null);
            setMessage(result.aiUsed === true ? "Gemini drafted a revised caption. Review before publishing." : "Plain-text cleanup complete. Gemini is not configured; no AI was used.");
          })} className="rounded-xl border border-[#b3d3c0] bg-[#e6f7ee] px-5 py-3 text-sm font-bold text-[#236b46] disabled:opacity-50">AI polish / clean caption</button>
          <button disabled={busy} onClick={() => void perform(async () => {
            const result = await send("/api/infra/google-business/preview", draft);
            setPreview(result); setMessage("Preview prepared. No external change was made.");
          })} className="rounded-xl bg-[#32885d] px-5 py-3 text-sm font-bold text-white disabled:opacity-50">Preview post</button>
          <button disabled={busy || !status?.connected || !status.writesEnabled} onClick={() => {
            if (!window.confirm("Publish this update to the connected Google Business Profile now?")) return;
            void perform(async () => { const result = await send("/api/infra/google-business/publish", { ...draft, confirm: "PUBLISH" });
              setMessage("Google returned a successful publish response: " + String(result.name || "created")); await loadStatus(); });
          }} className="rounded-xl border border-[#32885d] px-5 py-3 text-sm font-bold text-[#236b46] disabled:cursor-not-allowed disabled:opacity-40">Publish to Google</button>
        </div>
        {preview && <div className="mt-5 rounded-xl bg-[#f1f8f3] p-4"><p className="text-sm font-bold">Google-format preview (not published)</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all text-xs leading-6">{JSON.stringify(preview.payload, null, 2)}</pre></div>}
      </section>

      <section className="min-w-0 rounded-2xl border border-[#dce9e0] bg-white p-5 shadow-sm sm:p-7">
        <h2 className="text-xl font-bold">Location synchronization</h2>
        <p className="mt-2 text-sm text-[#607369]">Choose exactly which details to validate. Google requires the correct location type, eligible fields and an update mask.</p>
        <fieldset className="mt-5"><legend className="text-sm font-semibold">Fields to synchronize</legend>
          {selectableFields.map(field => <label key={field.key} className="mt-3 flex cursor-pointer items-center gap-3 text-sm">
            <input type="checkbox" checked={fields.includes(field.key)}
              onChange={e => setFields(old => e.target.checked ? [...old, field.key] : old.filter(x => x !== field.key))} className="accent-[#32885d]"/>
            {field.label}
          </label>)}
        </fieldset>
        <p className="mt-5 text-xs text-amber-800">A customer-facing physical address should only be published if the business is eligible to display one at that location. Confirm operating hours and phone number before applying.</p>
        <div className="mt-5 flex flex-wrap gap-2">
          <button disabled={busy || !fields.length} onClick={() => void perform(async () => {
            const result = await send("/api/infra/google-business/location", { fields, mode: "preview" });
            setEditPreview(result); setMessage("Location preview prepared. No external changes were made.");
          })} className="rounded-xl bg-[#32885d] px-4 py-3 text-sm font-bold text-white disabled:opacity-50">Preview changes</button>
          <button disabled={busy || !status?.connected || !fields.length} onClick={() => void perform(async () => {
            await send("/api/infra/google-business/location", { fields, mode: "validate" });
            setMessage("Google validated the selected fields; no changes were applied.");
          })} className="rounded-xl border border-[#32885d] px-4 py-3 text-sm font-bold text-[#236b46] disabled:opacity-40">Validate with Google</button>
          <button disabled={busy || !status?.connected || !status.writesEnabled || !fields.length} onClick={() => {
            if (!window.confirm("Apply selected business information changes to Google?")) return;
            void perform(async () => { await send("/api/infra/google-business/location", { fields, mode: "apply", confirm: "UPDATE_LOCATION" });
              setMessage("Google accepted the selected location changes."); await loadStatus(); });
          }} className="rounded-xl border border-amber-600 px-4 py-3 text-sm font-bold text-amber-900 disabled:opacity-40">Apply changes</button>
        </div>
        {editPreview && <div className="mt-5 rounded-xl bg-[#f1f8f3] p-4"><p className="text-sm font-bold">Selected field mask / patch preview</p>
          <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all text-xs leading-6">{JSON.stringify(editPreview, null, 2)}</pre></div>}
        <div className="mt-6 rounded-xl bg-[#e6f7ee] p-4 text-xs leading-6 text-[#315c41]">
          <strong>Google API requirements:</strong> Configure OAuth access, an owned account/location pair and approved API quota. Publishing must be deliberately enabled by an administrator. Preview mode works without these credentials.
        </div>
      </section>
    </div>
    {message && <p aria-live="polite" className="mt-5 rounded-xl bg-[#e6f7ee] p-4 text-sm text-[#21643f]">{message}</p>}
    {error && <p role="alert" className="mt-5 rounded-xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">{error}</p>}
    {busy && <p aria-live="polite" className="mt-3 text-xs text-[#51675b]">Processing your request…</p>}
    <section className="mt-8 rounded-2xl border border-[#dce9e0] bg-white p-5">
      <h2 className="font-bold">Agency services</h2>
      <div className="mt-3 flex flex-wrap gap-2">{PINCODE_BRAND.services.map(x => <span key={x} className="rounded-full bg-[#e6f7ee] px-3 py-2 text-xs text-[#24583e]">{x}</span>)}</div>
    </section>
  </div>;
}
