import { useLayoutEffect } from "react";
import { getMotion, motionReduced } from "@/lib/motion";

const SELECTOR = "header, .glass, [data-reveal]";

// Blur-and-rise reveal for page headers and cards: on load, on route change and as they scroll into view.
export function RevealController() {
  useLayoutEffect(() => {
    document.documentElement.dataset.motion = getMotion();
    const root = document.querySelector("main");
    if (!root) return;
    const watched = new WeakSet<Element>();
    let batch = 0;
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target as HTMLElement;
          io.unobserve(el);
          el.style.setProperty("--i", String(Math.min(batch++, 9)));
          el.classList.remove("pin-pre");
          el.classList.add("pin-in");
          el.addEventListener("animationend", () => el.classList.remove("pin-in"), { once: true });
        }
        requestAnimationFrame(() => { batch = 0; });
      },
      { rootMargin: "0px 0px -6% 0px" },
    );
    const hide = (el: Element) => {
      if (watched.has(el) || el.classList.contains("pin-in")) return;
      if (el.parentElement?.closest(SELECTOR) && el.parentElement.closest("main") === root && !el.matches("[data-reveal]")) return;
      watched.add(el);
      el.classList.add("pin-pre");
      io.observe(el);
    };
    const scan = () => {
      if (motionReduced()) return;
      root.querySelectorAll(SELECTOR).forEach(hide);
    };
    scan();
    const mo = new MutationObserver(scan);
    mo.observe(root, { childList: true, subtree: true });
    // Failsafe: never leave anything hidden.
    const failsafe = window.setInterval(() => {
      root.querySelectorAll(".pin-pre").forEach((el) => {
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) { el.classList.remove("pin-pre"); io.unobserve(el); }
      });
    }, 1600);
    const replay = () => {
      window.scrollTo({ top: 0 });
      root.querySelectorAll(SELECTOR).forEach((el) => {
        el.classList.remove("pin-in");
        watched.delete(el);
      });
      scan();
    };
    window.addEventListener("pin-replay-intro", replay);
    return () => {
      io.disconnect();
      mo.disconnect();
      window.clearInterval(failsafe);
      window.removeEventListener("pin-replay-intro", replay);
      root.querySelectorAll(".pin-pre").forEach((el) => el.classList.remove("pin-pre"));
    };
  }, []);
  return null;
}
