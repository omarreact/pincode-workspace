import { InlineLoader } from "@/components/preloader";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getMyWelcomeCard, getMyWelcomeDocs } from "@/server/fns";
import { saveBase64Pdf } from "@/lib/save-pdf";

type Card = Awaited<ReturnType<typeof getMyWelcomeCard>>;

const STEPS = [
  { id: "photo", title: "Add your photo", text: "It appears on your ID card.", to: "/profile" },
  { id: "tasks", title: "Open your tasks", text: "Plan, assign and ship.", to: "/tasks" },
  { id: "chat", title: "Say hello in chat", text: "Channels and direct messages.", to: "/chat" },
  { id: "notes", title: "Write in the Notepad", text: "English or বাংলা.", to: "/notepad" },
] as const;
const STEPS_KEY = "pincode.welcome.steps";

function readDone(): string[] {
  try {
    const v = JSON.parse(window.localStorage.getItem(STEPS_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}

/** A short burst of confetti on a canvas. Does nothing when the visitor prefers reduced motion. */
function confetti(canvas: HTMLCanvasElement) {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const w = (canvas.width = canvas.offsetWidth);
  const h = (canvas.height = canvas.offsetHeight);
  const colors = ["#00E894", "#00B6B9", "#0B8F62", "#0B3D2E", "#CDEEDD"];
  const bits = Array.from({ length: 110 }, () => ({
    x: w / 2 + (Math.random() - 0.5) * 80,
    y: h * 0.35,
    vx: (Math.random() - 0.5) * 11,
    vy: -Math.random() * 11 - 3,
    s: 5 + Math.random() * 6,
    r: Math.random() * Math.PI,
    vr: (Math.random() - 0.5) * 0.4,
    c: colors[Math.floor(Math.random() * colors.length)] as string,
  }));
  let frames = 0;
  const tick = () => {
    ctx.clearRect(0, 0, w, h);
    for (const b of bits) {
      b.vy += 0.28;
      b.x += b.vx;
      b.y += b.vy;
      b.r += b.vr;
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.rotate(b.r);
      ctx.fillStyle = b.c;
      ctx.fillRect(-b.s / 2, -b.s / 4, b.s, b.s / 2);
      ctx.restore();
    }
    if (++frames < 150) requestAnimationFrame(tick);
    else ctx.clearRect(0, 0, w, h);
  };
  requestAnimationFrame(tick);
}

const display = "'Inter Tight','Inter',system-ui,sans-serif";

function Rings({ pos }: { pos: "right" | "left" }) {
  const big = pos === "right" ? { right: -95, top: -70 } : { left: -110, bottom: -120 };
  const small = pos === "right" ? { right: -45, top: -20 } : { left: -60, bottom: -70 };
  return (
    <>
      <div style={{ position: "absolute", width: 290, height: 290, borderRadius: "50%", background: "rgba(255,255,255,.45)", border: "1px solid rgba(15,163,107,.2)", ...big }} />
      <div style={{ position: "absolute", width: 190, height: 190, borderRadius: "50%", border: "1px solid rgba(15,163,107,.2)", ...small }} />
    </>
  );
}

function Face({ children }: { children: React.ReactNode }) {
  return (
    <div
      style={{
        position: "absolute", inset: 0, overflow: "hidden", borderRadius: 20, backfaceVisibility: "hidden",
        background: "linear-gradient(135deg,#F4FFFA,#CDEEDD)", color: "#0B2A20", textAlign: "left", fontFamily: "Inter,system-ui,sans-serif",
        boxShadow: "0 30px 60px rgba(0,0,0,.45)",
      }}
    >
      {children}
    </div>
  );
}

function CardFront({ c }: { c: Card }) {
  return (
    <Face>
      <Rings pos="right" />
      <div style={{ position: "absolute", left: 18, top: 16, right: 18, display: "flex", alignItems: "center", gap: 8 }}>
        <img src="/brand/pincode-mark.png" alt="" width={22} height={22} />
        <div style={{ fontFamily: display, fontWeight: 800, fontSize: 13, letterSpacing: 0.4 }}>PINCODE IT</div>
        <div style={{ marginLeft: "auto", background: "rgba(255,255,255,.85)", borderRadius: 99, padding: "4px 10px", fontSize: 7.5, fontWeight: 700, letterSpacing: 1.6, color: "#0B8F62" }}>STAFF ID</div>
      </div>
      <div style={{ position: "absolute", left: 18, top: 56, width: 78, height: 98, borderRadius: 18, background: "#fff", border: "3px solid #fff", boxShadow: "0 8px 20px rgba(11,61,46,.22)", overflow: "hidden", boxSizing: "border-box", display: "flex", alignItems: "center", justifyContent: "center", fontFamily: display, fontWeight: 800, fontSize: 38, color: "#0B8F62" }}>
        {c.avatar ? <img src={c.avatar} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} /> : (c.name.trim().charAt(0) || "?").toUpperCase()}
      </div>
      <div style={{ position: "absolute", left: 112, top: 60, right: 16 }}>
        <div style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", fontFamily: display, fontWeight: 800, fontSize: 29, lineHeight: 1, letterSpacing: -1.3 }}>{c.name}</div>
        <div style={{ marginTop: 9, fontSize: 12, fontWeight: 700, color: "#0B8F62" }}>{c.title}</div>
      </div>
      <div style={{ position: "absolute", left: 112, top: 124, display: "flex", gap: 16 }}>
        <div><div style={{ fontSize: 6.5, fontWeight: 700, letterSpacing: 1.4, color: "#4F6A5F" }}>DEPARTMENT</div><div style={{ marginTop: 2, fontSize: 10.5, fontWeight: 800 }}>{c.department}</div></div>
        <div><div style={{ fontSize: 6.5, fontWeight: 700, letterSpacing: 1.4, color: "#4F6A5F" }}>MEMBER ID</div><div style={{ marginTop: 2, fontSize: 10.5, fontWeight: 800 }}>{c.code}</div></div>
      </div>
      <div style={{ position: "absolute", left: 18, right: 18, bottom: 14, display: "flex", alignItems: "center" }}>
        <div style={{ fontSize: 7, fontWeight: 700, letterSpacing: 1.8, color: "#4F6A5F" }}>BUILD · IMPROVE · SUPPORT</div>
        <div style={{ marginLeft: "auto", background: "#0B3D2E", color: "#fff", borderRadius: 99, padding: "5px 12px", fontSize: 7.5, fontWeight: 800, letterSpacing: 1.4 }}>{c.role}</div>
      </div>
    </Face>
  );
}

function CardBack({ c, qr }: { c: Card; qr: string | null }) {
  return (
    <div style={{ position: "absolute", inset: 0, transform: "rotateY(180deg)", backfaceVisibility: "hidden" }}>
      <Face>
        <Rings pos="left" />
        <div style={{ position: "absolute", left: 18, top: 16, display: "flex", alignItems: "center", gap: 8 }}>
          <img src="/brand/pincode-mark.png" alt="" width={20} height={20} />
          <div style={{ fontFamily: display, fontWeight: 800, fontSize: 12, letterSpacing: 0.4 }}>PINCODE IT</div>
        </div>
        <div style={{ position: "absolute", right: 18, top: 14, width: 96, height: 96, borderRadius: 14, background: "#fff", padding: 7, boxSizing: "border-box" }}>
          {qr ? <img src={qr} alt="QR code to your profile" style={{ width: "100%", height: "100%" }} /> : null}
        </div>
        <div style={{ position: "absolute", right: 18, top: 116, width: 96, textAlign: "center", fontSize: 6.5, fontWeight: 700, letterSpacing: 1.2, color: "#4F6A5F" }}>SCAN TO OPEN PROFILE</div>
        <div style={{ position: "absolute", left: 18, top: 58, maxWidth: 190 }}>
          <div style={{ fontSize: 7, fontWeight: 700, letterSpacing: 1.8, color: "#0B8F62" }}>CARD HOLDER</div>
          <div style={{ marginTop: 4, fontFamily: display, fontWeight: 800, fontSize: 21, lineHeight: 1, letterSpacing: -0.8, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{c.name}</div>
          <div style={{ marginTop: 6, fontSize: 9.5, fontWeight: 600, color: "#4F6A5F", overflow: "hidden", textOverflow: "ellipsis" }}>{c.email}</div>
        </div>
        <div style={{ position: "absolute", left: 18, top: 126, fontSize: 8, lineHeight: 1.55, color: "#4F6A5F" }}>
          If found, please return to<br /><b style={{ color: "#0B2A20" }}>PINCODE IT</b> · admin@pincodeit.com<br />Dhaka, Bangladesh
        </div>
        <div style={{ position: "absolute", left: 18, right: 18, bottom: 14, display: "flex", alignItems: "center" }}>
          <div style={{ fontSize: 7, fontWeight: 700, letterSpacing: 1.8, color: "#4F6A5F" }}>BUILD · IMPROVE · SUPPORT</div>
          <div style={{ marginLeft: "auto", background: "#0B3D2E", color: "#fff", borderRadius: 99, padding: "5px 12px", fontSize: 7.5, fontWeight: 800, letterSpacing: 1.2 }}>{c.code}</div>
        </div>
      </Face>
    </div>
  );
}

export function WelcomePage() {
  const card = useQuery({ queryKey: ["welcome-card"], queryFn: () => getMyWelcomeCard() });
  const [flipped, setFlipped] = useState(false);
  const [done, setDone] = useState<string[]>([]);
  const [qr, setQr] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [busy, setBusy] = useState<"card" | "letter" | null>(null);

  async function download(which: "card" | "letter") {
    setBusy(which);
    try {
      const d = await getMyWelcomeDocs();
      saveBase64Pdf(which === "card" ? d.card : d.letter, which === "card" ? `ID card ${d.code}.pdf` : "Joining letter.pdf");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create the document.");
    } finally {
      setBusy(null);
    }
  }

  useEffect(() => setDone(readDone()), []);
  useEffect(() => {
    const id = card.data?.userId;
    if (!id) return;
    let live = true;
    void import("qrcode").then((m) =>
      m.toDataURL(`${window.location.origin}/team/${id}`, { margin: 0, width: 240, color: { dark: "#0B3D2E", light: "#FFFFFF" } }).then((u) => live && setQr(u)),
    );
    return () => { live = false; };
  }, [card.data?.userId]);

  function toggle(id: string) {
    const next = done.includes(id) ? done.filter((d) => d !== id) : [...done, id];
    setDone(next);
    try { window.localStorage.setItem(STEPS_KEY, JSON.stringify(next)); } catch { /* storage unavailable */ }
    if (next.length === STEPS.length && canvasRef.current) confetti(canvasRef.current);
  }

  if (card.isPending) return <InlineLoader />;
  if (card.isError || !card.data) {
    return <p className="p-6 text-sm text-muted">Your welcome page is available once your account is active.</p>;
  }
  const c = card.data;
  const first = c.name.trim().split(/\s+/)[0] ?? c.name;
  const count = done.filter((d) => STEPS.some((s) => s.id === d)).length;

  return (
    <div className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl text-white" style={{ background: "radial-gradient(120% 80% at 70% 0%,#0E5A44 0%,#06241B 60%)" }}>
      <canvas ref={canvasRef} className="pointer-events-none absolute inset-0 z-10 h-full w-full" aria-hidden="true" />
      <div className="px-6 pb-10 pt-10 sm:px-12">
        <div className="text-[11px] font-bold tracking-[0.2em] text-[#00E894]">SURPRISE, YOU&rsquo;RE IN</div>
        <h1 className="mt-3 text-4xl font-extrabold leading-[0.98] tracking-tight sm:text-6xl" style={{ fontFamily: display, letterSpacing: "-0.04em" }}>
          Welcome to the team,<br /><span className="text-[#00E894]">{first}.</span>
        </h1>
        <p className="mt-4 max-w-md text-[15px] leading-relaxed text-[#B7D9CB]">Your workspace is live. Tap your ID card to flip it, then work through the first steps. Your joining letter and ID card are ready to download.</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <button type="button" onClick={() => download("card")} disabled={busy !== null} className="rounded-full bg-gradient-to-r from-[#00E894] to-[#00D5A3] px-5 py-2.5 text-sm font-bold text-[#06241B] disabled:opacity-60">{busy === "card" ? "Preparing…" : "Download ID card (PDF)"}</button>
          <button type="button" onClick={() => download("letter")} disabled={busy !== null} className="rounded-full border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10 disabled:opacity-60">{busy === "letter" ? "Preparing…" : "Joining letter (PDF)"}</button>
        </div>

        <div className="mt-10 flex justify-center">
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            aria-label={flipped ? "Show the front of your ID card" : "Show the back of your ID card"}
            className="rounded-[22px] outline-none focus-visible:ring-4 focus-visible:ring-[#00E894]/50"
            style={{ perspective: 1200, width: 340, height: 214, transform: "scale(var(--s,1))", transformOrigin: "center" }}
          >
            <div style={{ position: "relative", width: 340, height: 214, transformStyle: "preserve-3d", transition: "transform .8s cubic-bezier(.2,.8,.2,1)", transform: flipped ? "rotateY(180deg)" : "none" }}>
              <CardFront c={c} />
              <CardBack c={c} qr={qr} />
            </div>
          </button>
        </div>
        <p className="mt-4 text-center text-xs text-[#8FB8A8]">Tap the card to flip it</p>

        <div className="mt-10 flex items-end justify-between">
          <h2 className="text-lg font-bold" style={{ fontFamily: display }}>Your first steps</h2>
          <span className="text-xs font-semibold text-[#00E894]">{count} of {STEPS.length} done</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuemin={0} aria-valuemax={STEPS.length} aria-valuenow={count}>
          <div className="h-full rounded-full bg-gradient-to-r from-[#00E894] to-[#00B6B9] transition-all duration-500" style={{ width: `${(count / STEPS.length) * 100}%` }} />
        </div>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {STEPS.map((s, i) => {
            const on = done.includes(s.id);
            return (
              <li key={s.id} className="rounded-2xl border border-white/10 bg-white/[0.06] p-4">
                <div className="flex items-start gap-3">
                  <button
                    type="button"
                    onClick={() => toggle(s.id)}
                    role="checkbox"
                    aria-checked={on}
                    aria-label={`Mark "${s.title}" as ${on ? "not done" : "done"}`}
                    className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-full border text-xs font-bold transition-colors ${on ? "border-[#00E894] bg-[#00E894] text-[#06241B]" : "border-white/30 text-transparent hover:border-[#00E894]"}`}
                  >
                    ✓
                  </button>
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold tracking-widest text-[#00E894]">0{i + 1}</div>
                    <Link to={s.to} className={`text-[15px] font-bold hover:underline ${on ? "text-white/50 line-through" : ""}`}>{s.title}</Link>
                    <div className="text-xs text-[#9CC7B6]">{s.text}</div>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>

        {count === STEPS.length ? (
          <p className="mt-5 rounded-2xl border border-[#00E894]/40 bg-[#00E894]/10 px-4 py-3 text-sm font-semibold text-[#00E894]" role="status">
            All set. Welcome aboard, {first}! Open your dashboard and start.
          </p>
        ) : null}
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link to="/dashboard" className="rounded-full bg-gradient-to-r from-[#00E894] to-[#00D5A3] px-6 py-3 text-sm font-bold text-[#06241B]">Open your dashboard &rarr;</Link>
        </div>
      </div>
    </div>
  );
}
