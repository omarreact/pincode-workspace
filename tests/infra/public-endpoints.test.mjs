// The admin app's public and machine endpoints, moved to the workspace at the same paths.
// None has a signed-in user, so each must keep the check it had in the admin app.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../../", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");

const GUARDS = {
  "pinflix-events": [/rateLimit\(redis,req,"events",30\)/, /consent:z\.literal\(true\)/, /\.strict\(\)/],
  "pinflix-devices": [/rateLimit\(redis,req,"devices",6\)/, /rateLimit\(redis,req,"devices",8\)/],
  "pinflix-sync": [/process\.env\.CRON_SECRET/, /timingSafeEqual/, /if\(!authorized\(req\)\)return Response\.json\(\{error:"Unauthorized"\},\{status:401\}\)/],
  "public-enquiries": [/readInput\(request\)/, /saveEnquiry\(/],
  "public-assistant": [/readInput\(request\)/, /reserveChat\(request\)/],
  "webhooks-github": [/createHmac\("sha256", secret\)/, /timingSafeEqual/, /status: 401/],
  "webhooks-vercel": [/createHmac\("sha1", secret\)/, /timingSafeEqual/, /status: 401/],
};

test("each moved endpoint keeps its caller check", () => {
  const files = readdirSync(join(root, "src/server/public-endpoints")).filter((f) => f.endsWith(".ts")).map((f) => f.slice(0, -3)).sort();
  assert.deepEqual(files, Object.keys(GUARDS).sort());
  for (const [name, checks] of Object.entries(GUARDS)) {
    const src = read(`src/server/public-endpoints/${name}.ts`);
    for (const check of checks) assert.match(src, check, name);
  }
});

test("public support only accepts pincodeit.com and is rate-limited", () => {
  const schema = read("src/server/public-endpoints/support/schema.ts");
  assert.match(schema, /origin === "https:\/\/www\.pincodeit\.com" \|\| origin === "https:\/\/pincodeit\.com"/);
  const http = read("src/server/public-endpoints/support/http.ts");
  assert.match(http, /if \(!publicOrigin\(request\.headers\.get\("origin"\)\)\) throw new SupportError\(403/);
  assert.match(http, /size > 40000/);
  assert.match(read("src/server/public-endpoints/support/store.ts"), /async function budget/);
});

test("each route shim loads its module at the admin app's path", () => {
  const routes = {
    "pinflix/events": "pinflix-events", "pinflix/devices": "pinflix-devices", "pinflix/sync": "pinflix-sync",
    "public/enquiries": "public-enquiries", "public/assistant": "public-assistant",
    "webhooks/github": "webhooks-github", "webhooks/vercel": "webhooks-vercel",
  };
  for (const [path, module] of Object.entries(routes)) {
    const shim = read(`src/routes/api/${path}.ts`);
    assert.match(shim, new RegExp(`createFileRoute\\("/api/${path}"\\)`));
    assert.match(shim, new RegExp(`import\\("@/server/public-endpoints/${module}"\\)`));
  }
});

test("the PinFlix sync cron runs daily on the workspace", () => {
  const crons = JSON.parse(read("vercel.json")).crons;
  assert.deepEqual(crons, [{ path: "/api/pinflix/sync", schedule: "0 6 * * *" }]);
});
