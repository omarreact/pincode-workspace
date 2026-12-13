import { useEffect } from "react";

/**
 * Full-screen loading screen. The markup is rendered by the server, so it is on
 * screen before any JavaScript arrives; <PreloaderDone /> fades it out once the
 * app has mounted. The element is hidden with a class, never removed, so React
 * keeps owning it. A CSS failsafe hides it after 10 s even if scripts fail.
 */
export function Preloader() {
  return (
    <div id="app-preloader" role="status" aria-live="polite" aria-label="Loading PINCODE IT Team Workspace" suppressHydrationWarning>
      <div className="pl-card">
        <img src="/brand/pincode-mark.svg" alt="" width={56} height={56} className="pl-mark" />
        <div className="pl-name">PINCODE IT</div>
        <div className="pl-sub">Team Workspace</div>
        <div className="pl-bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}

export function PreloaderDone() {
  useEffect(() => {
    const el = document.getElementById("app-preloader");
    if (!el) return;
    // Wait a frame so the first real paint is already behind the overlay.
    const id = requestAnimationFrame(() => el.classList.add("is-done"));
    return () => cancelAnimationFrame(id);
  }, []);
  return null;
}

/** Same look as the first-load screen, for every later loading state. */
export function PageLoader() {
  return (
    <div className="pl-screen" role="status" aria-live="polite" aria-label="Loading">
      <div className="pl-card">
        <img src="/brand/pincode-mark.svg" alt="" width={56} height={56} className="pl-mark" />
        <div className="pl-name">PINCODE IT</div>
        <div className="pl-sub">Team Workspace</div>
        <div className="pl-bar" aria-hidden="true"><span /></div>
      </div>
    </div>
  );
}

/** Small version for a card, list or panel that is still loading. */
export function InlineLoader({ className = "" }: { className?: string }) {
  return (
    <div className={`pl-inline ${className}`} role="status" aria-live="polite" aria-label="Loading">
      <img src="/brand/pincode-mark.svg" alt="" width={28} height={28} className="pl-mark" />
      <div className="pl-bar" aria-hidden="true"><span /></div>
    </div>
  );
}
