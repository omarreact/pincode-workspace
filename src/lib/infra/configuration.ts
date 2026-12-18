/**
 * Which Infrastructure settings are present, ported from the admin app's Integration Settings page
 * (lib/integrations/configuration.ts). Names and on/off state only: never a value. Presence does
 * not mean the provider accepts the key; use the connection tests for that.
 * Pure so it can be unit-tested; the caller passes the environment after aliases are applied.
 */
type Environment = Record<string, string | undefined>;
type Definition = { id: string; name: string; href: string; variables: string[]; flags: string[]; guidance: string };

const firebase = ["FIREBASE_PROJECT_ID", "FIREBASE_CLIENT_EMAIL", "FIREBASE_PRIVATE_KEY"];
const redis = ["UPSTASH_REDIS_REST_URL", "UPSTASH_REDIS_REST_TOKEN"];

const definitions: Definition[] = [
  { id: "access", name: "Infrastructure access", href: "/infra", variables: ["GITHUB_ALLOWED_IDS"], flags: [],
    guidance: "Numeric GitHub user IDs of the owners, comma-separated. Owners link GitHub on their workspace profile; Super Admins always have access." },
  { id: "github", name: "GitHub repositories & files", href: "/infra/repositories", variables: ["GITHUB_PAT"], flags: ["GITHUB_FILE_WRITES_ENABLED"],
    guidance: "GITHUB_PAT, or the workspace GITHUB_TOKEN. Use a token with scoped repository permissions. File writes are limited to admin/* review branches." },
  { id: "cpanel", name: "cPanel hosting (UAPI)", href: "/infra/hosting/cpanel", variables: ["CPANEL_API_HOST", "CPANEL_API_USERNAME", "CPANEL_API_TOKEN"],
    flags: ["CPANEL_WRITES_ENABLED", "CPANEL_DESTRUCTIVE_ENABLED", "CPANEL_BACKUP_WRITES_ENABLED"],
    guidance: "CPANEL_HOST and CPANEL_USER from the cPanel card above count too. Keep the write switches off until the connection and external backups are verified. Set CPANEL_DOCUMENT_ROOTS to confirmed website roots only. Writes are recorded in the activity log first." },
  { id: "vercel", name: "Vercel management", href: "/infra/vercel", variables: ["VERCEL_TOKEN", "VERCEL_TEAM_ID"], flags: ["CONTROL_PLANE_WRITES_ENABLED"],
    guidance: "Scope the token to the intended team. Set CONTROL_PLANE_VERCEL_PROJECT_ID to protect this workspace before pause/resume." },
  { id: "launch", name: "Project creation", href: "/infra/control-plane", variables: ["GITHUB_PAT", "VERCEL_TOKEN", "VERCEL_TEAM_ID", ...redis],
    flags: ["CONTROL_PLANE_WRITES_ENABLED", "CONTROL_PLANE_LAUNCH_ENABLED"],
    guidance: "Launched projects join the shared project list. Redis still records launch idempotency and partial progress; review existing resources after a partial failure." },
  { id: "agency", name: "Agency CRM, clients & tasks", href: "/infra/agency-os", variables: firebase, flags: ["AGENCY_OPERATIONS_ENABLED"],
    guidance: "Firestore with the reviewed tenant-isolation rules. The staff and client portals stay on the old admin app." },
  { id: "provision", name: "Agency infrastructure provisioning", href: "/infra/agency-os", variables: [...firebase, "GITHUB_PAT", "VERCEL_TOKEN", "VERCEL_TEAM_ID"],
    flags: ["CONTROL_PLANE_WRITES_ENABLED", "AGENCY_PROVISION_ENABLED"],
    guidance: "Verify provider scope and staging resources before enabling. Partial creations are kept for manual recovery." },
  { id: "media", name: "Cloudinary media", href: "/infra/media", variables: ["CLOUDINARY_CLOUD_NAME", "CLOUDINARY_API_KEY", "CLOUDINARY_API_SECRET"], flags: ["CLOUDINARY_UPLOADS_ENABLED"],
    guidance: "Listing works here. Uploads still happen on the old admin app until the workspace security policy allows Cloudinary." },
  { id: "business", name: "Google Business Profile", href: "/infra/google-business", variables: ["GBP_CLIENT_ID", "GBP_CLIENT_SECRET", "GBP_ACCOUNT_ID", "GBP_LOCATION_ID", "GBP_TOKEN_ENCRYPTION_KEY"],
    flags: ["GBP_WRITES_ENABLED"],
    guidance: "GBP_CLIENT_ID/SECRET fall back to GOOGLE_CLIENT_ID/SECRET. Add /api/infra/google-business/oauth/callback on this domain to the OAuth client's redirect URIs, then connect from the Business Profile page." },
  { id: "ai", name: "AI assistant", href: "/infra/ai-tools", variables: ["GEMINI_API_KEY", ...redis], flags: ["PINCODE_AI_ENABLED"],
    guidance: "Redis provides the per-user hourly budget. GEMINI_MODEL is optional. Review AI results before use." },
  { id: "pinflix", name: "PinFlix analytics & announcements", href: "/infra/pinflix", variables: [...redis, "PINFLIX_ANALYTICS_PEPPER"], flags: [],
    guidance: "Use a 32+ character pepper. The public telemetry endpoints and the daily sync cron stay on the old admin app." },
];

export type ConfigurationGroup = ReturnType<typeof infraConfiguration>[number];

export function infraConfiguration(env: Environment) {
  const present = (name: string) => {
    if (name === "GBP_CLIENT_ID") return Boolean(env.GBP_CLIENT_ID?.trim() || env.GOOGLE_CLIENT_ID?.trim());
    if (name === "GBP_CLIENT_SECRET") return Boolean(env.GBP_CLIENT_SECRET?.trim() || env.GOOGLE_CLIENT_SECRET?.trim());
    return Boolean(env[name]?.trim());
  };
  return definitions.map((definition) => {
    const variables = definition.variables.map((name) => ({ name, configured: present(name) }));
    const flags = definition.flags.map((name) => ({ name, enabled: env[name] === "true" }));
    const issues: string[] = [];
    if (definition.id === "access" && env.GITHUB_ALLOWED_IDS && !env.GITHUB_ALLOWED_IDS.split(",").every((id) => /^\d+$/.test(id.trim()))) {
      issues.push("GITHUB_ALLOWED_IDS must contain only comma-separated numeric IDs.");
    }
    if (definition.id === "pinflix" && env.PINFLIX_ANALYTICS_PEPPER && env.PINFLIX_ANALYTICS_PEPPER.length < 32) {
      issues.push("PINFLIX_ANALYTICS_PEPPER must have at least 32 characters.");
    }
    return { ...definition, variables, flags, issues, configured: variables.every((v) => v.configured) && issues.length === 0 };
  });
}
