import { useMemo, useState, type FormEvent } from "react";

type Specialty = "coding" | "logo" | "banner" | "website" | "3d";
const tools: { category: Specialty; title: string; url: string; description: string; access: string }[] = [
  { category: "coding", title: "GitHub Copilot", url: "https://github.com/features/copilot", description: "IDE coding assistance and pull-request workflows.", access: "External subscription" },
  { category: "coding", title: "Cursor", url: "https://cursor.com/", description: "Agentic code editor for software development.", access: "External application" },
  { category: "coding", title: "Claude", url: "https://claude.ai/", description: "Architecture, debugging, explanation and code review.", access: "External application" },
  { category: "logo", title: "Recraft", url: "https://www.recraft.ai/", description: "Vector-oriented illustrations and brand asset concepts.", access: "External application" },
  { category: "logo", title: "Ideogram", url: "https://ideogram.ai/", description: "Typography-focused brand and logo concepts.", access: "External application" },
  { category: "banner", title: "Adobe Firefly", url: "https://firefly.adobe.com/", description: "Creative generation for campaign assets.", access: "External application" },
  { category: "banner", title: "Canva", url: "https://www.canva.com/", description: "Editable marketing collateral and social creatives.", access: "External application" },
  { category: "website", title: "Figma", url: "https://www.figma.com/", description: "UI/UX design systems and collaborative prototyping.", access: "External application" },
  { category: "website", title: "v0", url: "https://v0.app/", description: "UI generation and development prototypes.", access: "External application" },
  { category: "website", title: "Lovable", url: "https://lovable.dev/", description: "AI-assisted website and app creation.", access: "External application" },
  { category: "3d", title: "Meshy", url: "https://www.meshy.ai/", description: "3D asset generation and texture exploration.", access: "External application" },
  { category: "3d", title: "Tripo", url: "https://www.tripo3d.ai/", description: "3D generation and concept prototyping.", access: "External application" },
  { category: "3d", title: "Spline", url: "https://spline.design/", description: "Interactive 3D design and web experiences.", access: "External application" },
];

const categories: { key: Specialty; name: string }[] = [
  { key: "coding", name: "Coding" }, { key: "logo", name: "Logos" },
  { key: "banner", name: "Banners" }, { key: "website", name: "Websites" }, { key: "3d", name: "3D design" },
];
const specialties: Record<Specialty, string> = {
  coding: "Assist with maintainable, secure code, tests and debugging. Never claim code was run without evidence.",
  logo: "Give editable vector-first branding guidance, usage rights caveats and visual identity concepts.",
  banner: "Assist with campaign banners, copy hierarchy, formats and accessible contrast.",
  website: "Assist with responsive UI architecture, accessibility, Next.js and design-system requirements.",
  "3d": "Assist with modeling, geometry, topology, texturing and animation workflows; do not imply generated 3D files exist.",
};

export default function AIToolsHub({ role }: { role: string }) {
  const [category, setCategory] = useState<Specialty>(role === "designer" ? "logo" : "coding");
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);
  const filtered = useMemo(() => tools.filter(t => t.category === category), [category]);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!prompt.trim() || working) return;
    setWorking(true); setError(""); setAnswer("");
    try {
      const response = await fetch("/api/infra/ai/assist", {
        method: "POST", credentials: "same-origin",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: prompt.trim(), specialty: category }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || "The assistant is unavailable.");
      setAnswer(result.text || "No response was returned.");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Unable to contact the assistant.");
    } finally { setWorking(false); }
  }

  return <div className="mx-auto max-w-6xl p-4 sm:p-8">
    <div className="mb-7">
      <p className="text-xs font-bold uppercase tracking-[.22em] text-[#22b573]">PINCODE IT · Team AI workspace</p>
      <h1 className="mt-2 text-3xl font-black tracking-tight text-white">Your AI tools & specialist assistant</h1>
      <p className="mt-2 max-w-3xl text-sm text-slate-300">
        AI assistance is permission-controlled. External tools open their official websites and may require separate accounts.
        Links are not connected integrations.
      </p>
    </div>
    <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Specialization">
      {categories.map(item => <button key={item.key} type="button"
        aria-pressed={category === item.key} onClick={() => setCategory(item.key)}
        className={`rounded-xl px-4 py-2 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#22b573] ${category === item.key ? "bg-[#32885d] text-white" : "border border-[#365747] bg-[#192b20] text-slate-200 hover:bg-[#244332]"}`}>
        {item.name}
      </button>)}
    </div>
    <section aria-label="Suggested tools" className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
      {filtered.map(tool => <article key={tool.title} className="rounded-2xl border border-[#365747] bg-[#16241c] p-5">
        <h2 className="text-lg font-bold text-white">{tool.title}</h2>
        <p className="mt-2 min-h-12 text-sm text-slate-300">{tool.description}</p>
        <p className="mt-2 text-xs text-[#b1d9c1]">{tool.access} · No connected API assumed</p>
        <a href={tool.url} target="_blank" rel="noopener noreferrer" className="mt-4 inline-block text-sm font-bold text-[#78dda7] underline underline-offset-4">
          Open official website ↗
        </a>
      </article>)}
    </section>
    <section className="mt-8 rounded-2xl border border-[#365747] bg-[#16241c] p-5 sm:p-7">
      <h2 className="text-xl font-bold text-white">PINCODE AI · Specialist chat</h2>
      <p className="mt-2 text-sm text-slate-300">{specialties[category]}</p>
      <p className="mt-2 text-xs text-[#b1d9c1]">Uses the server-configured Gemini model only when an administrator enables the API key and rate limiter. Conversations are not saved.</p>
      <form onSubmit={submit} className="mt-5 space-y-3">
        <label htmlFor="ai-tool-prompt" className="block text-sm font-semibold text-white">What can I help you with?</label>
        <textarea id="ai-tool-prompt" value={prompt} onChange={event => setPrompt(event.target.value)}
          maxLength={4000} required rows={5} placeholder="Describe your task, design brief or coding problem…"
          className="w-full rounded-xl border border-[#365747] bg-[#101714] p-3 text-sm text-white placeholder:text-slate-400 focus-visible:outline-2 focus-visible:outline-[#22b573]"/>
        <button type="submit" disabled={working || !prompt.trim()}
          className="rounded-xl bg-[#32885d] px-5 py-3 text-sm font-bold text-white hover:bg-[#236b46] disabled:cursor-not-allowed disabled:opacity-50">
          {working ? "Thinking…" : "Ask PINCODE AI"}
        </button>
      </form>
      {error && <p role="alert" className="mt-4 rounded-lg border border-amber-500/50 bg-amber-950 p-3 text-sm text-amber-100">{error}</p>}
      {answer && <div aria-live="polite" className="mt-5 whitespace-pre-wrap break-words rounded-xl border border-[#365747] bg-[#101714] p-4 text-sm leading-7 text-slate-100">{answer}</div>}
    </section>
  </div>;
}
