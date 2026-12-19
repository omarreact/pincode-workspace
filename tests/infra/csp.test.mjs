// The workspace CSP allows Cloudinary uploads, video playback and Agency deliverable uploads with exact hosts only.
import test from "node:test";
import assert from "node:assert/strict";
import securityHeaders from "../../server/middleware/security-headers.ts";

async function csp() {
  const res = await securityHeaders({}, () => new Response("ok"));
  const value = res.headers.get("content-security-policy");
  return Object.fromEntries(value.split(";").map((part) => {
    const [name, ...sources] = part.trim().split(/\s+/);
    return [name, sources];
  }));
}

test("Cloudinary upload and playback hosts are allowed exactly", async () => {
  const policy = await csp();
  assert.ok(policy["connect-src"].includes("https://api.cloudinary.com"));
  assert.ok(policy["media-src"].includes("https://res.cloudinary.com"));
});

test("Agency deliverable uploads to Google Cloud Storage are allowed exactly", async () => {
  const policy = await csp();
  assert.ok(policy["connect-src"].includes("https://storage.googleapis.com"));
  assert.ok(!policy["script-src"].includes("https://storage.googleapis.com"));
});

test("no wildcard hosts and the rest of the policy is unchanged", async () => {
  const policy = await csp();
  for (const sources of Object.values(policy)) {
    assert.ok(!sources.some((s) => s.includes("*")), `wildcard in ${sources.join(" ")}`);
  }
  assert.deepEqual(policy["connect-src"], ["'self'", "https://grok.com", "https://www.googleapis.com", "https://api.cloudinary.com", "https://storage.googleapis.com"]);
  assert.deepEqual(policy["media-src"], ["'self'", "blob:", "https://res.cloudinary.com"]);
  assert.deepEqual(policy["default-src"], ["'self'"]);
  assert.deepEqual(policy["frame-ancestors"], ["'none'"]);
  assert.deepEqual(policy["form-action"], ["'self'"]);
});
