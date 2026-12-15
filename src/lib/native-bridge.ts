/**
 * Talks to the Android and Windows apps when the site runs inside one. In a normal browser every call is a no-op.
 * Android: the Capacitor "WorkspaceShell" plugin. Windows: the preload bridge `pincodeDesktop`.
 */
type Shell = {
  setUnreadCount?: (o: { count: number }) => Promise<unknown> | void;
  setMeetingActive?: (o: { active: boolean; screenShare?: boolean }) => Promise<unknown> | void;
  syncTodayTasks?: (o: { summary: string }) => Promise<unknown> | void;
};
type Win = Window & {
  Capacitor?: { Plugins?: { WorkspaceShell?: Shell } };
  PincodeBridge?: { setUnreadCount?: (n: number) => void; setMeetingActive?: (a: boolean, s?: boolean) => void; syncTodayTasks?: (s: string) => void };
  pincodeDesktop?: { setUnreadCount?: (n: number) => void };
};

function run(fn: (w: Win) => void) {
  if (typeof window === "undefined") return;
  try {
    fn(window as Win);
  } catch {
    /* the website works the same without a native shell */
  }
}
const quiet = (r: unknown) => void (r as Promise<unknown> | undefined)?.catch?.(() => undefined);

export const native = {
  setUnreadCount(count: number) {
    run((w) => {
      quiet(w.Capacitor?.Plugins?.WorkspaceShell?.setUnreadCount?.({ count }));
      w.PincodeBridge?.setUnreadCount?.(count);
      w.pincodeDesktop?.setUnreadCount?.(count);
    });
  },
  setMeetingActive(active: boolean, screenShare = false) {
    run((w) => {
      quiet(w.Capacitor?.Plugins?.WorkspaceShell?.setMeetingActive?.({ active, screenShare }));
      w.PincodeBridge?.setMeetingActive?.(active, screenShare);
    });
  },
  syncTodayTasks(summary: string) {
    run((w) => {
      quiet(w.Capacitor?.Plugins?.WorkspaceShell?.syncTodayTasks?.({ summary }));
      w.PincodeBridge?.syncTodayTasks?.(summary);
    });
  },
};
