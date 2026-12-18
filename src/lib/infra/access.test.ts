import { test } from "node:test";
import assert from "node:assert/strict";
import { infraAllowed, parseAllowedGithubIds, sameOriginMutation } from "./access.ts";

test("allow-list keeps only numeric ids", () => {
  assert.deepEqual(parseAllowedGithubIds(" 123, abc ,456,,"), ["123", "456"]);
  assert.deepEqual(parseAllowedGithubIds(undefined), []);
});

test("super admins are allowed; admins and others are not by role alone", () => {
  assert.equal(infraAllowed({ role: "super_admin", status: "active", githubIds: [], allowList: [] }), true);
  for (const role of ["admin", "project_manager", "developer", "designer", "viewer"]) {
    assert.equal(infraAllowed({ role, status: "active", githubIds: [], allowList: ["1"] }), false, role);
  }
});

test("the old admin owner (GitHub id on the allow-list) is allowed whatever the role", () => {
  assert.equal(infraAllowed({ role: "viewer", status: "active", githubIds: ["42"], allowList: ["42"] }), true);
  assert.equal(infraAllowed({ role: "viewer", status: "active", githubIds: ["43"], allowList: ["42"] }), false);
});

test("pending or suspended members are never allowed", () => {
  assert.equal(infraAllowed({ role: "super_admin", status: "pending", githubIds: [], allowList: [] }), false);
  assert.equal(infraAllowed({ role: "viewer", status: "suspended", githubIds: ["42"], allowList: ["42"] }), false);
});

test("mutations need an exact same-origin Origin header", () => {
  const ok = ["https://team.pincodeit.com"];
  assert.equal(sameOriginMutation({ origin: "https://team.pincodeit.com", secFetchSite: "same-origin" }, ok), true);
  assert.equal(sameOriginMutation({ origin: "https://team.pincodeit.com", secFetchSite: null }, ok), true);
  assert.equal(sameOriginMutation({ origin: "https://evil.example", secFetchSite: "cross-site" }, ok), false);
  assert.equal(sameOriginMutation({ origin: "https://admin.pincodeit.com", secFetchSite: "same-site" }, ok), false);
  assert.equal(sameOriginMutation({ origin: null, secFetchSite: "same-origin" }, ok), false);
});
