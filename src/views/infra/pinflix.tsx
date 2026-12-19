import AnalyticsConsole from "@/components/infra/pinflix/AnalyticsConsole";

/**
 * PinFlix Analytics, ported from the admin app's /pinflix page. The public endpoints the
 * PinFlix mobile app calls (events, devices) and the daily sync cron run in src/server/public-endpoints.
 */
export function InfraPinflixPage() {
  return <main className="mx-auto w-full max-w-7xl space-y-6 px-1 py-2">
    <header><h1 className="text-3xl font-bold">PinFlix Analytics</h1>
      <p className="mt-2 text-slate-600">Opted-in usage and subscriber announcements.</p></header>
    <AnalyticsConsole/>
  </main>;
}
