import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";
import { cpanelObjectId, signToken } from "./cpanel-storage.server.ts";

test("signToken produces payload.signature that the PHP side can verify", () => {
  const token = signToken("secret", { op: "get", id: "abcdefgh1234" }, 60, 1_000_000_000_000);
  const [payload, sig] = token.split(".");
  assert.equal(sig, createHmac("sha256", "secret").update(payload).digest("base64url"));
  const claims = JSON.parse(Buffer.from(payload, "base64url").toString());
  assert.deepEqual(claims, { op: "get", id: "abcdefgh1234", exp: 1_000_000_060 });
});

test("cpanelObjectId is a safe 8-64 character id", () => {
  for (const seed of ["fil0123", "a/b/../c", "", "x".repeat(200)]) {
    assert.match(cpanelObjectId(seed), /^[A-Za-z0-9_-]{8,64}$/);
  }
});
