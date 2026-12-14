// Motion preferences and helpers shared by the reveal controller, count-ups and Settings.
const KEY = "pin-motion";
export type MotionMode = "full" | "reduced";

export function motionReduced(): boolean {
  if (typeof window === "undefined") return false;
  try {
    if (localStorage.getItem(KEY) === "reduced") return true;
  } catch { /* private mode */ }
  return typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export function getMotion(): MotionMode {
  try {
    return localStorage.getItem(KEY) === "reduced" ? "reduced" : "full";
  } catch {
    return "full";
  }
}

export function setMotion(mode: MotionMode) {
  try { localStorage.setItem(KEY, mode); } catch { /* private mode */ }
  document.documentElement.dataset.motion = mode;
}

export function replayIntro() {
  window.dispatchEvent(new Event("pin-replay-intro"));
}
