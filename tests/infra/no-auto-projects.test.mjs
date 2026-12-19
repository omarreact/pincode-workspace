// Owner's rule (19 Dec 2026): projects are only added by people. Infrastructure code may link to an existing
// workspace project but must never insert or change rows in the projects table.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const root = new URL("../../", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");
const walk = (dir) => readdirSync(join(root, dir)).flatMap((name) => {
  const path = `${dir}/${name}`;
  return statSync(join(root, path)).isDirectory() ? walk(path) : [path];
});

test("no Infrastructure or public-endpoint code writes the projects table", () => {
  const files = [...walk("src/server/infra"), ...walk("src/server/public-endpoints")].filter((p) => p.endsWith(".ts"));
  const writers = files.filter((p) => /insert\s+into\s+projects\b|update\s+projects\b|delete\s+from\s+projects\b/i.test(read(p)));
  assert.deepEqual(writers, []);
});

test("the launch registry only links to an existing project", () => {
  const src = read("src/server/infra/registry.server.ts");
  assert.match(src, /if \(!projectId\) return "";/);
  assert.match(read("src/server/infra/control-plane/ledger.ts"), /state\.workspaceLinked = Boolean\(await saveRegistryEntry/);
  assert.match(read("src/components/infra/control-plane/LaunchForm.tsx"), /workspaceLinked === false/);
});
