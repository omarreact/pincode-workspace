import { test } from "node:test";
import assert from "node:assert/strict";
import { applyEnvAliases } from "./env-aliases.ts";

test("fills the admin name from the team name", () => {
  const env: Record<string, string | undefined> = { GITHUB_TOKEN: "t1", CPANEL_HOST: "h", CPANEL_USER: "u" };
  applyEnvAliases(env);
  assert.equal(env.GITHUB_PAT, "t1");
  assert.equal(env.CPANEL_API_HOST, "h");
  assert.equal(env.CPANEL_API_USERNAME, "u");
});

test("a value set under the admin name wins", () => {
  const env: Record<string, string | undefined> = { GITHUB_PAT: "own", GITHUB_TOKEN: "team" };
  applyEnvAliases(env);
  assert.equal(env.GITHUB_PAT, "own");
});

test("a filled value follows the team key and is removed with it", () => {
  const env: Record<string, string | undefined> = { GITHUB_TOKEN: "a" };
  applyEnvAliases(env);
  env.GITHUB_TOKEN = "b";
  applyEnvAliases(env);
  assert.equal(env.GITHUB_PAT, "b");
  delete env.GITHUB_TOKEN;
  applyEnvAliases(env);
  assert.equal(env.GITHUB_PAT, undefined);
});
