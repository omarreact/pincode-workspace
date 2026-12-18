// Ported from the admin app (tests/agency-operations.test.mjs); paths mapped by ./paths.mjs.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  leadMutationSchema, clientMutationSchema, projectRecordSchema,
  canManageLeads, canPublishDeliverable, canReviewDeliverable, taskTransitions,
} from "../../src/server/infra/agency/operations-schema.ts";

test("CRM rejects forbidden fields, invalid status, and missing lead revision", () => {
  assert.equal(leadMutationSchema.safeParse({
    action: "create", name: "A User", company: "Agency", email: "a@example.org",
    role: "admin",
  }).success, false);
  assert.equal(leadMutationSchema.safeParse({
    action: "update", id: "a", revision: 1, status: "approved",
  }).success, false);
  assert.equal(leadMutationSchema.safeParse({
    action: "update", id: "11111111-1111-4111-8111-111111111111", status: "qualified",
  }).success, false);
});
test("valid lead conversion requires an ID and reserved-safe tenant slug format", () => {
  const action = { action: "convert", id: "11111111-1111-4111-8111-111111111111",
    revision: 3, tenantId: "acme-labs", clientName: "Acme Labs" };
  assert.equal(leadMutationSchema.safeParse(action).success, true);
  assert.equal(leadMutationSchema.safeParse({ ...action, tenantId: "../other" }).success, false);
});
test("organizations and manual projects are server-validated", () => {
  assert.equal(clientMutationSchema.safeParse({
    action: "create", tenantId: "client-one", name: "Client One", contactEmail: "ops@example.org",
  }).success, true);
  assert.equal(projectRecordSchema.safeParse({
    tenantId: "client-one", name: "Website", slug: "website", domain: "",
  }).success, true);
  assert.equal(projectRecordSchema.safeParse({
    tenantId: "client-one", name: "Website", slug: "website", domain: "https://example.com",
  }).success, false);
});
test("role matrix enforces separate CRM and client review access", () => {
  assert.equal(canManageLeads("client"), false);
  assert.equal(canManageLeads("project_manager"), true);
  assert.equal(canPublishDeliverable("designer"), true);
  assert.equal(canPublishDeliverable("client"), false);
  assert.equal(canReviewDeliverable("client"), true);
  assert.equal(canReviewDeliverable("developer"), false);
});

test("task state transitions are constrained to reviewed lifecycle", () => {
  assert.equal(taskTransitions.todo.includes("in_progress"), true);
  assert.equal(taskTransitions.review.includes("done"), true);
  assert.equal(taskTransitions.todo.includes("done"), false);
});
