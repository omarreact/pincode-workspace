/**
 * Provider connection checks for the Integrations page. Pure (no imports, injected fetch) so they
 * can be unit-tested. They mirror the requests the admin app already uses successfully:
 *  - Vercel: team-scoped project list (/v9/projects?teamId=…), not /v2/user.
 *  - Cloudflare: account-owned tokens verify at /accounts/{id}/tokens/verify; user tokens at
 *    /user/tokens/verify. Both are tried.
 *  - Cloudinary: Admin API resource listing with Basic auth, as the media library does.
 * Messages never include key values or provider response bodies.
 */

export type CheckResult = { ok: boolean; message: string };
/** A key read for a check: its value, or a note that a saved value could not be decrypted. */
export type KeyRead = { value: string; unreadable?: boolean };
export type KeyReader = (name: string) => Promise<KeyRead>;
export type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const TIMEOUT_MS = 10_000;

export function unreadableMessage(name: string): string {
  return `The saved ${name} can't be read. It was probably saved before BETTER_AUTH_SECRET changed. Save it again on this page.`;
}

/** First non-empty key among names, or the first unreadable one so the message can say so. */
async function first(read: KeyReader, ...names: string[]): Promise<{ name: string; value: string; unreadable?: string }> {
  let unreadable: string | undefined;
  for (const name of names) {
    const r = await read(name);
    if (r.value.trim()) return { name, value: r.value.trim() };
    if (r.unreadable && !unreadable) unreadable = name;
  }
  return { name: names[0], value: "", unreadable };
}

function missing(k: { name: string; unreadable?: string }, label: string): CheckResult {
  return { ok: false, message: k.unreadable ? unreadableMessage(k.unreadable) : `No ${label} saved.` };
}

async function call(fetchImpl: Fetch, url: string, headers: Record<string, string>): Promise<Response | null> {
  try {
    return await fetchImpl(url, { headers, signal: AbortSignal.timeout(TIMEOUT_MS), redirect: "error" });
  } catch {
    return null;
  }
}

function rejected(res: Response | null, what: string): CheckResult {
  if (!res) return { ok: false, message: `Could not reach ${what}.` };
  if (res.status === 401 || res.status === 403) return { ok: false, message: `${what} rejected this key (${res.status}). Check the key and its permissions.` };
  if (res.status === 404) return { ok: false, message: `${what} answered 404. Check the account or team ID.` };
  if (res.status === 429) return { ok: false, message: `${what} is rate limiting requests. Try again in a minute.` };
  return { ok: false, message: `${what} answered ${res.status}.` };
}

export async function checkGithub(read: KeyReader, fetchImpl: Fetch): Promise<CheckResult> {
  const token = await first(read, "GITHUB_TOKEN", "GITHUB_PAT");
  if (!token.value) return missing(token, "GitHub access token");
  const res = await call(fetchImpl, "https://api.github.com/user", {
    authorization: `Bearer ${token.value}`, "user-agent": "pincode-workspace", accept: "application/vnd.github+json",
  });
  if (!res?.ok) return rejected(res, "GitHub");
  const body = await res.json().catch(() => ({})) as { login?: unknown };
  return { ok: true, message: typeof body.login === "string" ? `Connected as ${body.login}.` : "Connected." };
}

export async function checkVercel(read: KeyReader, fetchImpl: Fetch): Promise<CheckResult> {
  const token = await first(read, "VERCEL_TOKEN");
  if (!token.value) return missing(token, "Vercel access token");
  const team = await first(read, "VERCEL_TEAM_ID");
  if (team.unreadable) return { ok: false, message: unreadableMessage(team.unreadable) };
  const url = "https://api.vercel.com/v9/projects?limit=1" + (team.value ? "&teamId=" + encodeURIComponent(team.value) : "");
  const res = await call(fetchImpl, url, { authorization: `Bearer ${token.value}`, accept: "application/json" });
  if (!res?.ok) {
    const result = rejected(res, "Vercel");
    if (res && (res.status === 403 || res.status === 404) && !team.value) {
      return { ok: false, message: "Vercel rejected the request. If the token is scoped to a team, save VERCEL_TEAM_ID too." };
    }
    return result;
  }
  return { ok: true, message: team.value ? "Connected to the Vercel team." : "Connected to the personal Vercel account (no team ID saved)." };
}

export async function checkCloudflare(read: KeyReader, fetchImpl: Fetch): Promise<CheckResult> {
  const token = await first(read, "CLOUDFLARE_API_TOKEN");
  if (!token.value) return missing(token, "Cloudflare API token");
  const account = await first(read, "CLOUDFLARE_ACCOUNT_ID");
  const headers = { authorization: `Bearer ${token.value}`, accept: "application/json" };
  const verified = async (url: string) => {
    const res = await call(fetchImpl, url, headers);
    if (!res?.ok) return { res, ok: false };
    const body = await res.json().catch(() => ({})) as { success?: unknown; result?: { status?: unknown } };
    return { res, ok: body.success === true && (body.result?.status === undefined || body.result.status === "active") };
  };
  // Account-owned tokens only verify on the account endpoint; user tokens only on /user.
  if (account.value) {
    const a = await verified(`https://api.cloudflare.com/client/v4/accounts/${encodeURIComponent(account.value)}/tokens/verify`);
    if (a.ok) return { ok: true, message: "Connected (account API token)." };
  }
  const u = await verified("https://api.cloudflare.com/client/v4/user/tokens/verify");
  if (u.ok) return { ok: true, message: "Connected (user API token)." };
  if (!account.value) {
    return { ok: false, message: account.unreadable ? unreadableMessage(account.unreadable)
      : "Cloudflare did not accept this as a user token. If it is an account API token, save CLOUDFLARE_ACCOUNT_ID too." };
  }
  if (u.res && (u.res.ok || u.res.status === 401 || u.res.status === 403)) {
    return { ok: false, message: "Cloudflare rejected this token, or it is not active. Check the token and the account ID." };
  }
  return rejected(u.res, "Cloudflare");
}

export async function checkCloudinary(read: KeyReader, fetchImpl: Fetch): Promise<CheckResult> {
  const cloud = await first(read, "CLOUDINARY_CLOUD_NAME");
  const key = await first(read, "CLOUDINARY_API_KEY");
  const secret = await first(read, "CLOUDINARY_API_SECRET");
  for (const k of [cloud, key, secret]) if (!k.value) return missing(k, k.name);
  if (!/^[a-zA-Z0-9_-]{2,100}$/.test(cloud.value)) return { ok: false, message: "The Cloudinary cloud name does not look valid." };
  const basic = Buffer.from(key.value + ":" + secret.value).toString("base64");
  const res = await call(fetchImpl, `https://api.cloudinary.com/v1_1/${cloud.value}/resources/image/upload?max_results=1`,
    { authorization: "Basic " + basic, accept: "application/json" });
  if (!res?.ok) return rejected(res, "Cloudinary");
  return { ok: true, message: "Connected." };
}

/**
 * cPanel UAPI answers in two shapes: `{ status, data, errors }` from HTTPS /execute/, and
 * `{ apiversion, module, func, result: { status, data, errors } }` from the `uapi` command over
 * SSH (and some proxies). Accept both; status may be 1, "1" or true.
 */
export function unwrapUapi<T>(body: unknown, what: string): T {
  const outer = body && typeof body === "object" ? body as Record<string, unknown> : {};
  const inner = outer.result && typeof outer.result === "object" && "status" in (outer.result as object)
    ? outer.result as Record<string, unknown> : outer;
  if (![1, "1", true].includes(inner.status as never)) {
    const errors = Array.isArray(inner.errors) ? inner.errors.filter((e): e is string => typeof e === "string") : [];
    throw new Error(errors[0] ? errors[0].slice(0, 300) : `cPanel could not run ${what}.`);
  }
  return inner.data as T;
}

/** SSH port for cPanel: CPANEL_SSH_PORT when it is a valid port, else 22. */
export function sshPort(raw: string | undefined): number {
  const n = Number(raw?.trim());
  return Number.isInteger(n) && n > 0 && n < 65536 ? n : 22;
}
