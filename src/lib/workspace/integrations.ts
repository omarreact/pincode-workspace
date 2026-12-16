/** Providers and the keys each one can hold. Add a line here when a new feature needs a key. */
export type IntegrationKey = { key: string; label: string; hint?: string };
export type IntegrationProvider = { id: string; name: string; note: string; keys: IntegrationKey[]; testable: boolean };

export const INTEGRATIONS: IntegrationProvider[] = [
  {
    id: "google",
    name: "Google",
    note: "Each member's own Drive. Sign-in keys are read when the server starts, so set those in Vercel.",
    testable: false,
    keys: [
      { key: "GOOGLE_CLIENT_ID", label: "OAuth client ID" },
      { key: "GOOGLE_CLIENT_SECRET", label: "OAuth client secret" },
    ],
  },
  {
    id: "github",
    name: "GitHub",
    note: "Repository access. Sign-in keys are read when the server starts, so set those in Vercel.",
    testable: true,
    keys: [
      { key: "GITHUB_TOKEN", label: "Access token", hint: "Personal access token with repo read access" },
      { key: "GITHUB_CLIENT_ID", label: "OAuth client ID" },
      { key: "GITHUB_CLIENT_SECRET", label: "OAuth client secret" },
    ],
  },
  {
    id: "cloudflare",
    name: "Cloudflare",
    note: "Calls, email routing and bot protection.",
    testable: true,
    keys: [
      { key: "CLOUDFLARE_API_TOKEN", label: "API token", hint: "Used to check the token and manage DNS and email routing" },
      { key: "CLOUDFLARE_ACCOUNT_ID", label: "Account ID" },
      { key: "CLOUDFLARE_TURN_KEY_ID", label: "Calls TURN key ID" },
      { key: "CLOUDFLARE_TURN_API_TOKEN", label: "Calls TURN API token" },
      { key: "TURNSTILE_SECRET_KEY", label: "Turnstile secret" },
    ],
  },
  {
    id: "vercel",
    name: "Vercel",
    note: "Deployments and environment variables.",
    testable: true,
    keys: [
      { key: "VERCEL_TOKEN", label: "Access token" },
      { key: "VERCEL_TEAM_ID", label: "Team ID" },
    ],
  },
  {
    id: "cpanel",
    name: "cPanel hosting",
    note: "Create sub-domains and databases and install WordPress from the Hosting page. Create the token in cPanel under Manage API Tokens and paste it here, never in chat.",
    testable: true,
    keys: [
      { key: "CPANEL_HOST", label: "cPanel host name", hint: "For example cpanel.example.com" },
      { key: "CPANEL_USER", label: "cPanel username" },
      { key: "CPANEL_API_TOKEN", label: "API token", hint: "Shown only once by cPanel" },
    ],
  },
  {
    id: "resend",
    name: "Resend",
    note: "Outgoing email.",
    testable: true,
    keys: [{ key: "RESEND_API_KEY", label: "API key" }],
  },
  {
    id: "custom",
    name: "Other",
    note: "Any other service. Name the key in capitals, for example STRIPE_SECRET_KEY.",
    testable: false,
    keys: [],
  },
];

export const CUSTOM_KEY_RE = /^[A-Z][A-Z0-9_]{2,63}$/;
