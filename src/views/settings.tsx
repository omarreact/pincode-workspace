import { Bell, Sparkles, Volume2, VolumeX } from "lucide-react";
import { useEffect, useState } from "react";
import { Card, Page } from "@/components/ui";
import { DashTokensCard } from "@/views/dash-tokens";
import { getMotion, replayIntro, setMotion } from "@/lib/motion";
import { askNotificationPermission, getSoundPrefs, playSound, setSoundPrefs, subscribeSoundPrefs } from "@/lib/sound";

const SAMPLES = [["file", "File received"], ["message", "New message"], ["notify", "Notification"], ["alert", "Alert"]] as const;

export function SettingsPage() {
  const [prefs, setPrefs] = useState({ on: true, volume: 0.7 });
  const [perm, setPerm] = useState<string>("default");
  const [reduced, setReduced] = useState(false);
  useEffect(() => setReduced(getMotion() === "reduced"), []);
  useEffect(() => {
    setPrefs(getSoundPrefs());
    if (typeof Notification !== "undefined") setPerm(Notification.permission);
    return subscribeSoundPrefs(() => setPrefs(getSoundPrefs()));
  }, []);

  return (
    <Page title="Settings" lede="Preferences for this device.">
      <Card className="max-w-2xl space-y-5 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink">
            {prefs.on ? <Volume2 className="size-5" /> : <VolumeX className="size-5" />}
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Alert sounds</h2>
            <p className="text-sm text-muted">Play a sound for incoming files, chat messages and notifications while the workspace is open.</p>
          </div>
          <label className="relative inline-flex shrink-0 cursor-pointer items-center" aria-label="Alert sounds">
            <input type="checkbox" className="peer sr-only" checked={prefs.on} onChange={(e) => setSoundPrefs({ on: e.target.checked })} />
            <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
            <span className="absolute left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
          </label>
        </div>

        <label className="block text-sm font-medium">
          Volume <span className="font-normal text-muted">{Math.round(prefs.volume * 100)}%</span>
          <input
            type="range"
            min={5}
            max={100}
            value={Math.round(prefs.volume * 100)}
            disabled={!prefs.on}
            onChange={(e) => setSoundPrefs({ volume: Number(e.target.value) / 100 })}
            className="mt-2 w-full accent-[var(--color-accent)] disabled:opacity-50"
          />
        </label>

        <div>
          <p className="mb-2 text-sm font-medium">Try a sound</p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SAMPLES.map(([key, label]) => (
              <button key={key} type="button" className="min-h-11 rounded-full border border-line px-3 text-sm hover:bg-surface-2" onClick={() => playSound(key, { force: true })}>
                {label}
              </button>
            ))}
          </div>
        </div>
      </Card>

      <Card className="max-w-2xl space-y-4 p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink"><Sparkles className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Reduce motion</h2>
            <p className="text-sm text-muted">Turn off the fade-in, count-up and sliding effects on this device.</p>
          </div>
          <label className="relative inline-flex shrink-0 cursor-pointer items-center" aria-label="Reduce motion">
            <input type="checkbox" className="peer sr-only" checked={reduced} onChange={(e) => { setReduced(e.target.checked); setMotion(e.target.checked ? "reduced" : "full"); }} />
            <span className="h-6 w-11 rounded-full bg-line transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent" />
            <span className="absolute left-0.5 size-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
          </label>
        </div>
        <button type="button" className="min-h-11 rounded-full border border-line px-4 text-sm font-medium hover:bg-surface-2" onClick={replayIntro}>Replay intro animation</button>
      </Card>

      <Card className="max-w-2xl p-5">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-ink"><Bell className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <h2 className="font-semibold">Desktop and phone notifications</h2>
            <p className="text-sm text-muted">
              {perm === "granted" ? "On. You get a notification when the app is in the background." : perm === "denied" ? "Blocked in your browser. Allow notifications for this site in the browser's site settings." : perm === "unsupported" ? "This browser does not support notifications." : "Off. Turn them on to hear about files and messages when this tab is hidden."}
            </p>
          </div>
          {perm === "default" ? (
            <button type="button" className="min-h-11 shrink-0 rounded-full bg-accent px-4 text-sm font-medium text-accent-fg hover:bg-accent-hover" onClick={() => { askNotificationPermission(); window.setTimeout(() => setPerm(typeof Notification === "undefined" ? "unsupported" : Notification.permission), 1500); }}>
              Turn on
            </button>
          ) : null}
        </div>
      </Card>
      <DashTokensCard />
    </Page>
  );
}
