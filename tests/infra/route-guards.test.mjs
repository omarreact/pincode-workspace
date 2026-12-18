// Every Infrastructure API route must check the signed-in user and the owner/Super Admin rule
// before doing anything. All guards lead to `requireInfra()` in src/server/infra/api.server.ts:
//   read / mutate / authenticate                  -> requireInfra
//   getUser / requireUser                         -> requireInfra (null / 401 when not allowed)
//   getActor / requireActor / authorize / projectMutationActor (Agency) -> getUser
//   protectGoogleBusiness (Google Business)       -> getUser
// This test fails when a new route file uses none of them, or a guard stops reaching requireInfra.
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

const GUARDS = /\b(read|mutate|authenticate|requireInfra|getUser|requireUser|getActor|requireActor|authorize|projectMutationActor|protectGoogleBusiness)\(/;

test("every infrastructure route handler calls a guard", () => {
  const routes = walk("src/server/infra/routes").filter((path) => path.endsWith(".ts"));
  assert.ok(routes.length > 40, `expected the ported routes, found ${routes.length}`);
  const unguarded = routes.filter((path) => !GUARDS.test(read(path)));
  assert.deepEqual(unguarded, []);
});

test("every /api/infra file route loads a handler module that exists", () => {
  const shims = walk("src/routes/api/infra").filter((path) => path.endsWith(".ts"));
  for (const shim of shims) {
    const match = read(shim).match(/import\("@\/server\/infra\/routes\/([\w-]+)"\)/);
    assert.ok(match, `${shim} does not load a handler from src/server/infra/routes`);
    assert.doesNotThrow(() => read(`src/server/infra/routes/${match[1]}.ts`), `${shim} -> missing ${match[1]}.ts`);
  }
});

test("each guard reaches requireInfra", () => {
  const core = read("src/server/infra/api.server.ts");
  assert.match(core, /async function authenticate[\s\S]*?await requireInfra\(\)/);
  assert.match(core, /export async function read\([\s\S]*?authenticate\(/);
  assert.match(core, /export async function mutate<[\s\S]*?authenticate\(/);
  assert.match(read("src/server/infra/control-plane/api.ts"), /core\.read\(/);
  assert.match(read("src/server/infra/control-plane/api.ts"), /core\.mutate\(/);
  assert.match(read("src/server/infra/auth.server.ts"), /getUser\(\)[\s\S]*?await requireInfra\(\)/);
  assert.match(read("src/server/infra/agency/permissions.ts"), /getActor\(\)[\s\S]*?await getUser\(\)/);
  assert.match(read("src/server/infra/agency/operations-server.ts"), /function authorize[\s\S]*?await getActor\(\)/);
  assert.match(read("src/server/infra/agency/operations-server.ts"), /function projectMutationActor[\s\S]*?await getActor\(\)/);
  assert.match(read("src/server/infra/google-business/route-guard.ts"), /await getUser\(\)/);
});
