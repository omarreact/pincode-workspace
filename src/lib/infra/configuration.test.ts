import { test } from "node:test";
import assert from "node:assert/strict";
import { infraConfiguration } from "./configuration.ts";

test("reports names and on/off state only, never values", () => {
  const out = infraConfiguration({ VERCEL_TOKEN: "secret-token-value", VERCEL_TEAM_ID: "team_x", CONTROL_PLANE_WRITES_ENABLED: "true" });
  const vercel = out.find((g) => g.id === "vercel")!;
  assert.equal(vercel.configured, true);
  assert.deepEqual(vercel.flags, [{ name: "CONTROL_PLANE_WRITES_ENABLED", enabled: true }]);
  assert.ok(!JSON.stringify(out).includes("secret-token-value"));
  assert.ok(!JSON.stringify(out).includes("team_x"));
});

test("Google Business accepts the GOOGLE_* client as a fallback", () => {
  const g = infraConfiguration({ GOOGLE_CLIENT_ID: "a", GOOGLE_CLIENT_SECRET: "b" }).find((x) => x.id === "business")!;
  assert.equal(g.variables.find((v) => v.name === "GBP_CLIENT_ID")?.configured, true);
});

test("flags a malformed GitHub allow-list", () => {
  const g = infraConfiguration({ GITHUB_ALLOWED_IDS: "123,abc" }).find((x) => x.id === "access")!;
  assert.equal(g.configured, false);
  assert.equal(g.issues.length, 1);
});
