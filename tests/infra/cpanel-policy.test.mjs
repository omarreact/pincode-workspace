// Ported from the admin app (tests/cpanel-policy.test.mjs); paths mapped by ./paths.mjs.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { allowedRoots, safeSitePath, validAccount, validHost, validDatabase, deletionConfirmation } from "../../src/server/infra/cpanel/policy.ts";

import { file, teamPath } from "./paths.mjs";

test("cPanel hostname and account are fixed server-side and strictly validated", () => {
  assert.equal(validHost("cpanel.example.com"), true);
  for (const bad of ["localhost", "127.0.0.1", "example.com:2083", "https://example.com", "admin.internal", ""]) {
    assert.equal(validHost(bad), false, bad);
  }
  assert.equal(validAccount("akogsfas"), true);
  assert.equal(validAccount("akogsfas;rm"), false);
});

test("file browser is restricted to configured website roots and blocks traversal", () => {
  const roots = allowedRoots("public_html,holy-international.com,muqaddasfashionllc.com");
  for (const ok of ["public_html", "public_html/wp-content/uploads", "holy-international.com"]) {
    assert.equal(safeSitePath(ok, roots), ok);
  }
  for (const bad of [".ssh", "etc", "/home/akogsfas", "public_html/../.ssh",
    "public_html/%2e%2e/.ssh", "public_html//wp-admin", "public_html\\..\\etc",
    "public_html/.hidden:cmd"]) {
    assert.equal(safeSitePath(bad, roots), null, bad);
  }
});

test("database operations require account ownership and explicit typed confirmation", () => {
  assert.equal(validDatabase("akogsfas_999", "akogsfas"), true);
  assert.equal(validDatabase("another_999", "akogsfas"), false);
  assert.equal(validDatabase("akogsfas_foo;DROP", "akogsfas"), false);
  assert.equal(deletionConfirmation("akogsfas_999"), "DELETE akogsfas_999");
});

test("credentials never reach client code and destruction is gated", () => {
  const service = file("lib/cpanel/service.ts");
  const route = file("app/api/cpanel/operations/route.ts");
  const browser = file("components/cpanel/CpanelConsole.tsx");
  assert.match(service, /CPANEL_API_TOKEN/);
  assert.match(service, /CPANEL_DESTRUCTIVE_ENABLED/);
  assert.match(service, /auditStore/);
  assert.match(route, /getOrigin/);
  assert.match(route, /backupVerified/);
  assert.doesNotMatch(browser, /CPANEL_API_TOKEN|Authorization: cpanel/);
  assert.doesNotMatch(file(".env.example"), /QTOHVE2CBCCL1SN62CSH3KMS3P9HEERL/);
});
