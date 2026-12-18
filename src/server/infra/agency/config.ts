export function agencyServerConfigured(): boolean {
  return Boolean(
    process.env.FIREBASE_PROJECT_ID &&
    process.env.FIREBASE_CLIENT_EMAIL &&
    process.env.FIREBASE_PRIVATE_KEY,
  );
}
export function agencyClientConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
    process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
    process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
  );
}
export function agencyProvisionConfigured(): boolean {
  return agencyServerConfigured() &&
    Boolean(process.env.GITHUB_PAT?.trim()) &&
    Boolean(process.env.VERCEL_TOKEN?.trim()) &&
    Boolean(process.env.VERCEL_TEAM_ID?.trim()) &&
    process.env.AGENCY_PROVISION_ENABLED === "true" &&
    process.env.CONTROL_PLANE_WRITES_ENABLED === "true";
}
