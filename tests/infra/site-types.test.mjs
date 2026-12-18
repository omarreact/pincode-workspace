// Ported from the admin app (tests/site-types.test.mjs); paths mapped by ./paths.mjs.
import test from "node:test";
import assert from "node:assert/strict";
import { siteTypes, starterFiles, definition } from "../../src/server/infra/control-plane/site-types.ts";

test("seven unique project types with correct hosting capabilities", () => {
  assert.equal(siteTypes.length, 7);
  assert.equal(new Set(siteTypes.map(item => item.id)).size, 7);
  assert.equal(definition("headless-wordpress").hosting, "hybrid");
  assert.equal(definition("wordpress").hosting, "external");
  assert.equal(definition("php").hosting, "external");
  assert.equal(definition("react").framework, "vite");
});

test("each site type creates a unique complete GitHub source manifest", () => {
  for (const site of siteTypes) {
    const files = starterFiles(site.id, "example-site");
    assert.ok(files.length >= 2, site.id);
    assert.equal(new Set(files.map(file => file.path)).size, files.length, site.id);
    for (const file of files) {
      assert.ok(file.path.length > 0, site.id);
      assert.ok(file.content.trim().length > 0, file.path);
      assert.ok(!file.content.includes("TODO"), file.path);
      assert.ok(!file.path.startsWith("/"), file.path);
    }
  }
});

test("React and Next.js contain deployable application entrypoints", () => {
  const react = starterFiles("react", "example-site");
  assert.ok(react.some(file => file.path === "src/main.tsx"));
  assert.ok(react.some(file => file.path === "vite.config.ts"));
  const nextjs = starterFiles("nextjs", "example-site");
  assert.ok(nextjs.some(file => file.path === "app/page.tsx"));
  assert.ok(nextjs.some(file => file.path === "app/layout.tsx"));
  const node = starterFiles("nodejs", "example-site");
  assert.ok(node.some(file => file.path === "api/health.js"));
});

test("Headless WordPress source separates PHP origin from Next.js frontend", () => {
  const headless = starterFiles("headless-wordpress", "example-site");
  assert.ok(headless.some(file => file.path === "lib/wordpress.ts"));
  assert.ok(headless.some(file => file.path === "app/api/revalidate/route.ts"));
  assert.ok(headless.some(file => file.path.endsWith("pincode-publish.php")));
  assert.ok(headless.some(file => file.path === ".env.example"));
  const wordpress = starterFiles("wordpress", "example-site");
  assert.ok(wordpress.some(file => file.path.endsWith("pincode-publish.php")));
});
