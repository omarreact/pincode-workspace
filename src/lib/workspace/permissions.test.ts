import assert from "node:assert/strict";
import test from "node:test";
import { can, scopeOf } from "./permissions.ts";

test("admins delete anything, only the super admin deletes members", () => {
  assert.equal(can("admin", "delete", "project"), true);
  assert.equal(can("admin", "delete", "member"), false);
  assert.equal(can("super_admin", "delete", "member"), true);
});

test("developers and designers delete only what they created", () => {
  assert.equal(can("developer", "delete", "document", { userId: "u1", ownerId: "u1" }), true);
  assert.equal(can("developer", "delete", "document", { userId: "u1", ownerId: "u2" }), false);
  assert.equal(can("designer", "delete", "project"), false);
});

test("viewers are read-only", () => {
  for (const a of ["create", "update", "delete"] as const) {
    assert.equal(can("viewer", a, "task", { userId: "u", ownerId: "u", inProject: true }), false);
  }
  assert.equal(can("viewer", "read", "task", { inProject: true }), true);
});

test("keys and the audit log stay with administrators", () => {
  assert.equal(scopeOf("project_manager", "integration", "read"), "none");
  assert.equal(can("admin", "read", "audit"), true);
  assert.equal(can("developer", "read", "audit"), false);
});

test("unknown roles get nothing", () => {
  assert.equal(can("ghost", "read", "task", { inProject: true }), false);
});
