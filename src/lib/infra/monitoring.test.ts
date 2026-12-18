import { test } from "node:test";
import assert from "node:assert/strict";
import { productionState, summarise } from "./monitoring.ts";

test("counts ready, failing, building and unknown projects", () => {
  const summary = summarise([
    { id: "1", name: "a", state: "READY" },
    { id: "2", name: "b", state: "ERROR" },
    { id: "3", name: "c", state: "BUILDING" },
    { id: "4", name: "d", state: null },
    { id: "5", name: "e", state: "ready" },
  ]);
  assert.deepEqual(summary, { connected: true, projects: 5, ready: 2, failing: 1, building: 1, unknown: 1, failingNames: ["b"] });
});

test("reads the production state first, then the latest deployment", () => {
  assert.equal(productionState({ id: "1", name: "a", targets: { production: { readyState: "READY" } }, latestDeployments: [{ readyState: "ERROR" }] }), "READY");
  assert.equal(productionState({ id: "1", name: "a", latestDeployments: [{ readyState: "ERROR" }] }), "ERROR");
  assert.equal(productionState({ id: "1", name: "a" }), null);
});
