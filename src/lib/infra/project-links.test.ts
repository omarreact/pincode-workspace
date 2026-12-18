import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanDomain, validateProjectInfra } from "./project-links.ts";

const base = { projectId: "prj_abc123", hosting: "vercel" };

test("accepts a full set of links and cleans the domain", () => {
  const out = validateProjectInfra({ ...base, vercelProjectId: "prj_AbC12345xyz", vercelProjectName: "my-site", domain: "https://Example.com/path", cpanelAccount: "akogsfas", cpanelDocroot: "/public_html/site/" });
  assert.equal(out.domain, "example.com");
  assert.equal(out.cpanelDocroot, "public_html/site");
});

test("empty values clear links", () => {
  const out = validateProjectInfra({ ...base, domain: "", vercelProjectId: "" });
  assert.equal(out.domain, "");
  assert.equal(out.vercelProjectId, "");
});

test("rejects unsafe or malformed values", () => {
  assert.throws(() => validateProjectInfra({ ...base, vercelProjectId: "abc" }), /prj_/);
  assert.throws(() => validateProjectInfra({ ...base, domain: "not a domain" }), /domain/);
  assert.throws(() => validateProjectInfra({ ...base, cpanelDocroot: "public_html/../.ssh" }), /folder/);
  assert.throws(() => validateProjectInfra({ ...base, cpanelAccount: "a;rm" }), /cPanel/);
  assert.throws(() => validateProjectInfra({ ...base, hosting: "aws" }), /Vercel/);
  assert.throws(() => validateProjectInfra({ projectId: "../x" }), /Unknown project/);
});

test("cleanDomain strips scheme, path and trailing dot", () => {
  assert.equal(cleanDomain("HTTP://www.Example.org./a?b"), "www.example.org");
});
