import assert from "node:assert/strict";
import test from "node:test";
import {
  assertAllowedFile,
  canManageProjects,
  canWrite,
  fileExtension,
  isAdmin,
  MAX_FILE_BYTES,
  parseMentions,
  recurDays,
  sanitizeFileName,
} from "./pure.ts";

test("sanitize strips paths and dots", () => {
  assert.equal(sanitizeFileName("../../etc/passwd"), "passwd");
  assert.equal(sanitizeFileName(".."), "file");
  assert.equal(fileExtension("build.APK"), "apk");
});

test("rejects unknown and env files", () => {
  assert.throws(() => assertAllowedFile("payload.exe.sh"));
  assert.throws(() => assertAllowedFile(".env"));
  assert.equal(assertAllowedFile("release build.apk"), "release build.apk");
});

test("office project files are allowed and are not capped at 1.2 MB", () => {
  assert.ok(MAX_FILE_BYTES >= 500 * 1024 * 1024);
  for (const name of [
    "site.zip",
    "pack.rar",
    "app.apk",
    "setup.exe",
    "plan.pdf",
    "spec.docx",
    "sheet.xlsx",
    "deck.pptx",
    "logo.png",
    "photo.jpg",
    "demo.mp4",
    "main.ts",
  ]) {
    assert.equal(assertAllowedFile(name), name);
  }
});

test("permissions", () => {
  assert.equal(isAdmin("admin"), true);
  assert.equal(isAdmin("developer"), false);
  assert.equal(canWrite("viewer"), false);
  assert.equal(canWrite("designer"), true);
  assert.equal(canManageProjects("project_manager"), true);
  assert.equal(canManageProjects("developer"), false);
});

test("mentions and recurrence", () => {
  assert.deepEqual(parseMentions("hey @Faruk and @design"), ["faruk", "design"]);
  assert.equal(recurDays("weekly"), 7);
  assert.equal(recurDays(""), null);
});
