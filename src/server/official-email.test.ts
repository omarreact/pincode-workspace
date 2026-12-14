import assert from "node:assert/strict";
import { test } from "node:test";
import { baseLocalPart, pickLocalPart } from "./official-email.ts";

test("uses the first name, ASCII only", () => {
  assert.equal(baseLocalPart("Faruk Khan"), "faruk");
  assert.equal(baseLocalPart("  Omar-Faruk "), "omar");
  assert.equal(baseLocalPart("José Álvarez"), "jose");
});

test("falls back to the personal email, then to member", () => {
  assert.equal(baseLocalPart("ফারুক খান", "farukkhanone@gmail.com"), "farukkhanone");
  assert.equal(baseLocalPart("ফারুক", ""), "member");
  assert.equal(baseLocalPart("7up"), "m7up");
});

test("never hands out reserved or taken names", () => {
  assert.equal(pickLocalPart("admin", new Set()), "admin2");
  assert.equal(pickLocalPart("faruk", new Set(["faruk"])), "faruk2");
  assert.equal(pickLocalPart("faruk", new Set(["faruk", "faruk2"])), "faruk3");
  assert.equal(pickLocalPart("sam", new Set()), "sam");
});
