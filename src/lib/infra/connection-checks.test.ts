import { test } from "node:test";
import assert from "node:assert/strict";
import {
  checkCloudflare, checkCloudinary, checkGithub, checkVercel, sshPort, unwrapUapi,
  type Fetch, type KeyReader,
} from "./connection-checks.ts";

const keys = (values: Record<string, string>, unreadable: string[] = []): KeyReader =>
  async (name) => ({ value: values[name] ?? "", unreadable: unreadable.includes(name) });

/** Records requested URLs and answers from a table of (url prefix → response). */
function fakeFetch(routes: [string, () => Response][]) {
  const calls: string[] = [];
  const fn: Fetch = async (url) => {
    calls.push(url);
    const hit = routes.find(([prefix]) => url.startsWith(prefix));
    if (!hit) throw new Error("network");
    return hit[1]();
  };
  return { fn, calls };
}

test("Vercel check lists team projects instead of /v2/user", async () => {
  const f = fakeFetch([["https://api.vercel.com/v9/projects", () => Response.json({ projects: [] })]]);
  const r = await checkVercel(keys({ VERCEL_TOKEN: "t", VERCEL_TEAM_ID: "team_1" }), f.fn);
  assert.equal(r.ok, true);
  assert.equal(f.calls[0], "https://api.vercel.com/v9/projects?limit=1&teamId=team_1");
  assert.ok(!f.calls.some((u) => u.includes("/v2/user")));
});

test("Vercel check explains a missing team id when a team token is refused", async () => {
  const f = fakeFetch([["https://api.vercel.com/", () => new Response("", { status: 403 })]]);
  const r = await checkVercel(keys({ VERCEL_TOKEN: "t" }), f.fn);
  assert.equal(r.ok, false);
  assert.match(r.message, /VERCEL_TEAM_ID/);
});

test("Cloudflare account tokens verify on the account endpoint", async () => {
  const f = fakeFetch([
    ["https://api.cloudflare.com/client/v4/accounts/acc1/tokens/verify", () => Response.json({ success: true, result: { status: "active" } })],
    ["https://api.cloudflare.com/client/v4/user/tokens/verify", () => Response.json({ success: false }, { status: 401 })],
  ]);
  const r = await checkCloudflare(keys({ CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "acc1" }), f.fn);
  assert.deepEqual(r, { ok: true, message: "Connected (account API token)." });
});

test("Cloudflare user tokens still verify on /user when the account endpoint refuses them", async () => {
  const f = fakeFetch([
    ["https://api.cloudflare.com/client/v4/accounts/", () => Response.json({ success: false }, { status: 401 })],
    ["https://api.cloudflare.com/client/v4/user/tokens/verify", () => Response.json({ success: true, result: { status: "active" } })],
  ]);
  const r = await checkCloudflare(keys({ CLOUDFLARE_API_TOKEN: "t", CLOUDFLARE_ACCOUNT_ID: "acc1" }), f.fn);
  assert.equal(r.ok, true);
});

test("Cloudflare without an account id suggests saving one", async () => {
  const f = fakeFetch([["https://api.cloudflare.com/", () => Response.json({ success: false }, { status: 401 })]]);
  const r = await checkCloudflare(keys({ CLOUDFLARE_API_TOKEN: "t" }), f.fn);
  assert.equal(r.ok, false);
  assert.match(r.message, /CLOUDFLARE_ACCOUNT_ID/);
});

test("a saved key that cannot be decrypted is reported, not treated as missing", async () => {
  const r = await checkVercel(keys({}, ["VERCEL_TOKEN"]), fakeFetch([]).fn);
  assert.equal(r.ok, false);
  assert.match(r.message, /can't be read/);
  assert.match(r.message, /BETTER_AUTH_SECRET/);
});

test("GitHub accepts the admin key name GITHUB_PAT", async () => {
  const f = fakeFetch([["https://api.github.com/user", () => Response.json({ login: "owner" })]]);
  const r = await checkGithub(keys({ GITHUB_PAT: "t" }), f.fn);
  assert.deepEqual(r, { ok: true, message: "Connected as owner." });
});

test("Cloudinary check uses the Admin API with Basic auth and never echoes the secret", async () => {
  let auth = "";
  const fn: Fetch = async (_url, init) => { auth = String((init?.headers as Record<string, string>).authorization); return new Response("", { status: 401 }); };
  const r = await checkCloudinary(keys({ CLOUDINARY_CLOUD_NAME: "demo", CLOUDINARY_API_KEY: "12345", CLOUDINARY_API_SECRET: "very-secret-value" }), fn);
  assert.equal(r.ok, false);
  assert.match(auth, /^Basic /);
  assert.ok(!r.message.includes("very-secret-value"));
});

test("unreachable providers give a plain message", async () => {
  const r = await checkGithub(keys({ GITHUB_TOKEN: "t" }), async () => { throw new Error("down"); });
  assert.deepEqual(r, { ok: false, message: "Could not reach GitHub." });
});

test("cPanel UAPI answers are accepted in both the HTTPS and the SSH (wrapped) shape", () => {
  assert.deepEqual(unwrapUapi({ status: 1, data: { home: "/home/a" } }, "x"), { home: "/home/a" });
  assert.deepEqual(unwrapUapi({ apiversion: 3, module: "Variables", func: "get_user_information", result: { status: 1, data: { home: "/home/a" } } }, "x"), { home: "/home/a" });
  assert.deepEqual(unwrapUapi({ result: { status: "1", data: [] } }, "x"), []);
  assert.throws(() => unwrapUapi({ result: { status: 0, errors: ["Access denied"] } }, "x"), /Access denied/);
  assert.throws(() => unwrapUapi(null, "Variables::get_user_information"), /Variables::get_user_information/);
});

test("cPanel SSH port defaults to 22 and accepts CPANEL_SSH_PORT", () => {
  assert.equal(sshPort(undefined), 22);
  assert.equal(sshPort("2222"), 2222);
  assert.equal(sshPort("abc"), 22);
  assert.equal(sshPort("70000"), 22);
});
