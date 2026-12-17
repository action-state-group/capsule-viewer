// SPDX-License-Identifier: Apache-2.0
// capsule-viewer#1475: the payer's receipt shows the token count the provider says it billed. The fixture is
// capsules-plugin's (crates/evidence-plugin/tests/fixtures/deal-receipt-billed-usage.bundle.json, its PR 640).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { standInContext } from "./aacContext.js";
import { loadScript, renderInto, ROOT } from "./receiptScripts.js";

const BUNDLE = JSON.parse(readFileSync(join(ROOT, "tests", "testdata", "mesh-billed", "deal-receipt-billed-usage.bundle.json"), "utf8"));
const RECORD = BUNDLE.extensions["x-mesh-settlement-v1"].billed_usage;

// The page's card for the count, from the fixture edited by *edit*. The edit is made after the stand-in verification,
// so these exercise what the page does with a record it was told is verified.
async function card(edit = () => {}) {
  const lib = loadScript("unilateral");
  const module = lib.registered[0];
  const checked = standInContext(structuredClone(BUNDLE), {});
  const bundle = structuredClone(BUNDLE);
  edit(bundle, bundle.records.find((r) => r.capsule_id === RECORD).model_attestation.compute_attestation["x-mesh-settlement-v1"]);
  const context = { ...checked, bundle };
  expect(await module.canRender(context)).toBe(true);
  const host = renderInto(lib, module, await module.buildModel(context), "L2");
  const found = [...host.L0.querySelectorAll(".cv-metric")].find((m) => m.querySelector(".cv-metric__label").textContent === "Billed tokens");
  return [...found.querySelectorAll("dd")].map((d) => d.textContent);
}

describe("the payer's billed token count", () => {
  it("says the count with its source, a stated zero as 0", async () => {
    expect(await card()).toEqual(["12 prompt · 0 completion", "Provider's statement"]);
  });

  it("says cached tokens where the record holds them", async () => {
    expect(await card((b, block) => { block.cached_tokens = 4; })).toEqual(["12 prompt (4 cached) · 0 completion", "Provider's statement"]);
  });

  it("says a whole prompt as cached", async () => {
    expect(await card((b, block) => { block.cached_tokens = 12; })).toEqual(["12 prompt (12 cached) · 0 completion", "Provider's statement"]);
  });

  it("draws - where the bundle points to no record", async () => {
    expect(await card((b) => { delete b.extensions["x-mesh-settlement-v1"]; })).toEqual(["-"]);
  });

  it.each([
    ["a record the bundle does not carry", (b) => { b.extensions["x-mesh-settlement-v1"].billed_usage = "0".repeat(64); }],
    ["another phase", (b, block) => { block.phase = "settled"; }],
    ["another source", (b, block) => { block.usage_source = "estimated"; }],
    ["a count that is no whole number", (b, block) => { block.completion_tokens = -1; }],
    ["a record that moves an amount", (b, block) => { block.amount_msat = 1; }],
    ["a record that states no amount", (b, block) => { delete block.amount_msat; }],
    ["more cached tokens than prompt tokens", (b, block) => { block.cached_tokens = 13; }],
  ])("takes no figure from %s", async (_name, edit) => {
    expect(await card(edit)).toEqual(["not checked here"]);
  });
});
