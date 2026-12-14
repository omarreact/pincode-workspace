/**
 * Tiny alert-sound system. Tones are synthesized with the Web Audio API, so no
 * audio files are shipped. Browsers only allow sound after a user gesture; the
 * first click/tap/key anywhere in the app unlocks it.
 */
export type SoundName = "file" | "message" | "notify" | "alert" | "sent" | "done" | "ring" | "join" | "leave";

type Note = { f: number; t: number; d: number; type?: OscillatorType; g?: number };

const SOUNDS: Record<SoundName, Note[]> = {
  // Incoming file request: bright, rising double chime.
  file: [
    { f: 784, t: 0, d: 0.16 },
    { f: 1047, t: 0.16, d: 0.16 },
    { f: 1319, t: 0.32, d: 0.3 },
  ],
  // New chat message: soft two-note pop.
  message: [
    { f: 880, t: 0, d: 0.1, type: "triangle" },
    { f: 1175, t: 0.11, d: 0.18, type: "triangle" },
  ],
  // General notification: single clear ping.
  notify: [{ f: 988, t: 0, d: 0.28, type: "sine" }],
  // Needs attention (errors, failed transfer): lower, firm tone.
  alert: [
    { f: 440, t: 0, d: 0.16, type: "square", g: 0.5 },
    { f: 330, t: 0.18, d: 0.26, type: "square", g: 0.5 },
  ],
  // Incoming call: classic two-tone ring.
  ring: [
    { f: 659, t: 0, d: 0.18, type: "triangle" },
    { f: 523, t: 0.2, d: 0.18, type: "triangle" },
    { f: 659, t: 0.5, d: 0.18, type: "triangle" },
    { f: 523, t: 0.7, d: 0.22, type: "triangle" },
  ],
  join: [{ f: 600, t: 0, d: 0.1, g: 0.7 }, { f: 900, t: 0.1, d: 0.16, g: 0.7 }],
  leave: [{ f: 700, t: 0, d: 0.1, g: 0.7 }, { f: 450, t: 0.1, d: 0.18, g: 0.7 }],
  sent: [{ f: 660, t: 0, d: 0.08, type: "sine", g: 0.6 }, { f: 990, t: 0.08, d: 0.12, type: "sine", g: 0.6 }],
  done: [
    { f: 523, t: 0, d: 0.12 },
    { f: 659, t: 0.12, d: 0.12 },
    { f: 784, t: 0.24, d: 0.12 },
    { f: 1047, t: 0.36, d: 0.3 },
  ],
};

const KEY = "pin-sound";
type Prefs = { on: boolean; volume: number };
let ctx: AudioContext | null = null;
let unlocked = false;
const listeners = new Set<() => void>();

export function getSoundPrefs(): Prefs {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Prefs>;
      return { on: parsed.on !== false, volume: Math.min(1, Math.max(0.05, Number(parsed.volume ?? 0.7))) };
    }
  } catch {
    /* storage can be unavailable; fall through to defaults */
  }
  return { on: true, volume: 0.7 };
}

export function setSoundPrefs(next: Partial<Prefs>) {
  const merged = { ...getSoundPrefs(), ...next };
  try {
    localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    /* ignore */
  }
  listeners.forEach((fn) => fn());
}

export function subscribeSoundPrefs(fn: () => void) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}

function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
  }
  return ctx;
}

/** Call once at startup: the first user gesture unlocks audio for the whole session. */
export function installSoundUnlock() {
  if (typeof window === "undefined" || unlocked) return;
  const unlock = () => {
    const c = audio();
    if (c && c.state === "suspended") void c.resume().catch(() => undefined);
    unlocked = true;
    for (const ev of ["pointerdown", "keydown", "touchstart"]) window.removeEventListener(ev, unlock);
  };
  for (const ev of ["pointerdown", "keydown", "touchstart"]) window.addEventListener(ev, unlock, { passive: true });
}

export function playSound(name: SoundName, opts?: { force?: boolean }) {
  const prefs = getSoundPrefs();
  if (!prefs.on && !opts?.force) return;
  const c = audio();
  if (!c) return;
  if (c.state === "suspended") void c.resume().catch(() => undefined);
  if (c.state !== "running") return; // still locked: stay silent instead of throwing
  const now = c.currentTime + 0.02;
  for (const n of SOUNDS[name]) {
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = n.type ?? "sine";
    osc.frequency.value = n.f;
    const peak = 0.22 * prefs.volume * (n.g ?? 1);
    gain.gain.setValueAtTime(0.0001, now + n.t);
    gain.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), now + n.t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + n.t + n.d);
    osc.connect(gain).connect(c.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.05);
  }
}

/** Desktop notification when the tab is in the background (only if the person allowed it). */
export function showSystemNotification(title: string, body: string, onClick?: () => void) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted" || !document.hidden) return;
  try {
    const n = new Notification(title, { body, tag: title + body });
    n.onclick = () => {
      window.focus();
      onClick?.();
      n.close();
    };
  } catch {
    /* some mobile browsers only allow notifications through a service worker */
  }
}

export function askNotificationPermission() {
  if (typeof Notification === "undefined" || Notification.permission !== "default") return;
  void Notification.requestPermission().catch(() => undefined);
}
