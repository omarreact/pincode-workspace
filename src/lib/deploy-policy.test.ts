import assert from "node:assert/strict";
import test from "node:test";
import {
  assertInsecureLanAllowed,
  assertPersistentDatabase,
  classifyLoadError,
  isPrivateLanHost,
  lanOrigins,
  lanSignupAllowed,
  maxUploadBytes,
  resolveDeploymentMode,
  resolveStorageDriver,
} from "./deploy-policy.ts";
import { channelAccess as accessChannel, fileActivityVisible as fileVisible } from "./workspace/access.ts";

test("lan mode refuses an in-memory database", () => {
  assert.equal(resolveDeploymentMode({ explicit: "lan", hasDatabaseUrl: false }), "lan");
  assert.throws(() => assertPersistentDatabase({ mode: "lan" }), /in-memory/);
  assert.doesNotThrow(() => assertPersistentDatabase({ mode: "lan", databaseUrl: "postgres://db/app" }));
  assert.equal(resolveDeploymentMode({ hasDatabaseUrl: false }), "preview");
  assert.doesNotThrow(() => assertPersistentDatabase({ mode: "preview" }));
});

test("hosted vercel keeps database blobs; lan uses the filesystem", () => {
  assert.equal(resolveStorageDriver({ mode: "lan" }), "filesystem");
  assert.equal(resolveStorageDriver({ mode: "hosted", vercel: "1" }), "database");
  assert.equal(resolveStorageDriver({ mode: "preview", storageDriver: "database" }), "database");
  assert.equal(maxUploadBytes({ driver: "filesystem" }), 500 * 1024 * 1024);
  assert.equal(maxUploadBytes({ driver: "database", configured: 900_000_000 }), 25 * 1024 * 1024);
});

test("insecure cookies are an explicit private-LAN opt-in", () => {
  assert.equal(isPrivateLanHost("192.168.1.8"), true);
  assert.equal(isPrivateLanHost("8.8.8.8"), false);
  assert.doesNotThrow(() => assertInsecureLanAllowed({ enabled: true, baseUrl: "http://192.168.1.8" }));
  assert.throws(() => assertInsecureLanAllowed({ enabled: true, baseUrl: "https://example.com" }), /private LAN/);
  assert.deepEqual(lanOrigins({ mode: "lan" }).slice(0, 1), ["http://192.168.1.8"]);
});

test("lan sign-up is invite-only after the first account", () => {
  assert.equal(lanSignupAllowed({ mode: "lan", memberCount: 0, hasInvite: false }), true);
  assert.equal(lanSignupAllowed({ mode: "lan", memberCount: 3, hasInvite: false }), false);
  assert.equal(lanSignupAllowed({ mode: "lan", memberCount: 3, hasInvite: true }), true);
  assert.equal(lanSignupAllowed({ mode: "preview", memberCount: 3, hasInvite: false }), true);
  assert.ok(lanOrigins({ mode: "lan" }).includes("http://192.168.1.8"));
});
test("dashboard failures are not treated as loading", () => {
  assert.equal(classifyLoadError("Unauthorized"), "unauthorized");
  assert.equal(classifyLoadError("connect ECONNREFUSED 127.0.0.1:5432"), "database");
  assert.equal(classifyLoadError("Project not found."), "failed");
  assert.equal(classifyLoadError("Sign in to continue"), "unauthorized");
});

test("project channels do not auto-join outsiders", () => {
  assert.equal(
    accessChannel({ alreadyMember: false, isPrivate: false, projectId: "prj", projectMember: false, admin: false }),
    "deny",
  );
  assert.equal(
    accessChannel({ alreadyMember: false, isPrivate: false, projectId: "prj", projectMember: true, admin: false }),
    "join",
  );
  assert.equal(
    accessChannel({ alreadyMember: false, isPrivate: false, projectId: null, projectMember: false, admin: false }),
    "join",
  );
  assert.equal(
    accessChannel({ alreadyMember: true, isPrivate: true, projectId: "prj", projectMember: false, admin: false }),
    "member",
  );
  assert.equal(
    fileVisible({ admin: false, actorIsSelf: false, ownerIsSelf: false, projectVisible: false, hasGrant: false, fileMissing: false }),
    false,
  );
  assert.equal(fileVisible({ admin: false, actorIsSelf: true, ownerIsSelf: false, projectVisible: false, hasGrant: false, fileMissing: true }), true);
});
