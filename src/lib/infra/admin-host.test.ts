import test from "node:test";
import assert from "node:assert/strict";
import { adminHostRedirect, isAdminHost } from "./admin-host.ts";

const T = "https://team.pincodeit.com";

test("only the admin address is handled", () => {
  assert.equal(isAdminHost("admin.pincodeit.com"), true);
  assert.equal(isAdminHost("ADMIN.pincodeit.com:443"), true);
  assert.equal(isAdminHost("team.pincodeit.com"), false);
  assert.equal(isAdminHost("admin.pincodeit.com.evil.test"), false);
  assert.equal(isAdminHost(null), false);
});

test("API routes and non-GET requests are served, never redirected", () => {
  for (const path of ["/api/pinflix/events", "/api/public/enquiries", "/api/webhooks/github", "/api/pinflix/sync", "/api"]) {
    assert.equal(adminHostRedirect("GET", path, ""), null, path);
  }
  assert.equal(adminHostRedirect("POST", "/settings", ""), null);
  assert.equal(adminHostRedirect("OPTIONS", "/", ""), null);
});

test("pages go to the matching workspace page", () => {
  assert.equal(adminHostRedirect("GET", "/", ""), T + "/infra");
  assert.equal(adminHostRedirect("HEAD", "/vercel", ""), T + "/infra/vercel");
  assert.equal(adminHostRedirect("GET", "/hosting/cpanel", ""), T + "/infra/hosting/cpanel");
  assert.equal(adminHostRedirect("GET", "/admin/google-business", ""), T + "/infra/google-business");
  assert.equal(adminHostRedirect("GET", "/admin", ""), T + "/infra/agency-os");
  assert.equal(adminHostRedirect("GET", "/settings", "?tab=x"), T + "/admin/integrations");
  assert.equal(adminHostRedirect("GET", "/repositories", "?q=a"), T + "/infra/repositories?q=a");
  assert.equal(adminHostRedirect("GET", "/repositories/site-1", "?path=src"), T + "/infra/repositories/site-1?path=src");
  assert.equal(adminHostRedirect("GET", "/repositories/a/b", ""), T + "/infra/repositories");
  assert.equal(adminHostRedirect("GET", "/vercel/extra", ""), T + "/infra/vercel");
});

test("login, the old portals and unknown pages go to the workspace home", () => {
  for (const path of ["/login", "/team-login", "/manager", "/client/abc", "/x"]) {
    assert.equal(adminHostRedirect("GET", path, "?next=/a"), T + "/", path);
  }
});
