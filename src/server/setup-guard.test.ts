import assert from "node:assert/strict";
import { test } from "node:test";
import { assertSetupAllowed, setupMode } from "./setup-guard.server.ts";

const hosted = { DATABASE_URL: "postgres://example" };

test("hosted deployment without SETUP_TOKEN is locked (fail closed)", () => {
  assert.equal(setupMode(hosted), "locked");
  assert.throws(() => assertSetupAllowed("anything", hosted), /locked/i);
});

test("preview/dev without a token stays open", () => {
  assert.equal(setupMode({}), "open");
  assert.doesNotThrow(() => assertSetupAllowed(undefined, {}));
});

test("a configured SETUP_TOKEN is required and compared exactly", () => {
  const env = { ...hosted, SETUP_TOKEN: "correct-horse-battery-staple" };
  assert.equal(setupMode(env), "token");
  assert.doesNotThrow(() => assertSetupAllowed("correct-horse-battery-staple", env));
  assert.doesNotThrow(() => assertSetupAllowed("  correct-horse-battery-staple  ", env));
  assert.throws(() => assertSetupAllowed("wrong", env), /not correct/i);
  assert.throws(() => assertSetupAllowed("", env), /not correct/i);
  assert.throws(() => assertSetupAllowed(undefined, env), /not correct/i);
});

test("SETUP_TOKEN also protects non-hosted deployments", () => {
  assert.equal(setupMode({ SETUP_TOKEN: "x-token-value" }), "token");
});
