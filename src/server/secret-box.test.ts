import assert from "node:assert/strict";
import test from "node:test";

process.env.BETTER_AUTH_SECRET = "test-secret-test-secret-test-secret-1234";
const { sealSecret, openSecret, isEncrypted } = await import("./secret-box.server.ts");

test("round-trips and hides the plaintext", () => {
  const sealed = sealSecret("ghp_example_token");
  assert.ok(isEncrypted(sealed));
  assert.ok(!sealed.includes("ghp_example_token"));
  assert.equal(openSecret(sealed), "ghp_example_token");
});

test("uses a fresh nonce each time", () => {
  assert.notEqual(sealSecret("same"), sealSecret("same"));
});

test("legacy plaintext passes through; tampering throws", () => {
  assert.equal(openSecret("plain-legacy"), "plain-legacy");
  const sealed = sealSecret("abc");
  const bad = sealed.slice(0, -3) + (sealed.endsWith("AAA") ? "BBB" : "AAA");
  assert.throws(() => openSecret(bad));
});
