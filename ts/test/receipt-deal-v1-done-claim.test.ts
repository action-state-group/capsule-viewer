// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
/**
 * The "Done" line claims only what the page checked (capsule-viewer#742): "both sides say the same" is the row statuses of
 * the holder's sealed report, which this page never recomputes (its check of the other side's half covers their agreement
 * only, ts/src/counterparty-half.ts), so the line always says "reported, not checked here", the badge's words.
 */
import { describe, expect, it } from "vitest";
import { RECEIPT_CORE } from "../src/receipt-core.generated.js";
import { FIXTURES, drawPage } from "./helpers/receipt-deal-v1-pages.js";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const core = RECEIPT_CORE as {
  createModule(
    kind: string,
    env: object,
  ): {
    buildModel(context: unknown): Promise<Obj>;
    render(model: unknown, host: object): void;
  };
};
const PLAIN = "Done: recorded as settled, and both sides say the same";
const UNCHECKED =
  "Done: recorded as settled; both sides say the same, reported, not checked here";

async function moodWith(bundle: Obj, edit: (m: Obj) => void): Promise<string> {
  const mod = core.createModule("deal", {
    verification: () => ({ verifier: "test", outcome: "verified", checks: [] }),
    assurance: () => ({
      bundle_digest: "ab".repeat(32),
      witnesses: "withheld",
      countersignatures: [],
      report_checked: "pass",
    }),
  });
  const m = await mod.buildModel({
    bundle,
    records: (bundle["records"] as Obj[]).map((r) => r["capsule_id"]),
    resolvedDisclosures: new Map(),
    root: null,
    completeness: { memberships: {} },
  });
  edit(m);
  const host = {
    L0: document.createElement("div"),
    L1: document.createElement("div"),
    L2: document.createElement("div"),
    depth: "L2",
  };
  mod.render(m, host);
  return host.L0.querySelector("[data-mood]")?.textContent ?? "";
}

describe("the Done line claims only what the page checked (#742)", () => {
  it("every fixture page that draws Done says the outcome is reported, not checked here", async () => {
    let seen = 0;
    for (const f of FIXTURES) {
      const root = await drawPage(f, null);
      const mood = root.querySelector('[data-mood="done"]');
      if (mood === null) continue;
      seen++;
      expect(mood.textContent, f.name).toBe(UNCHECKED);
      expect(root.textContent, f.name).not.toContain(PLAIN);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("even where this page checked the other side's half, the outcome stays reported (the half covers the agreement only)", async () => {
    const done = [];
    for (const x of FIXTURES)
      if ((await drawPage(x, null)).querySelector('[data-mood="done"]'))
        done.push(x);
    expect(done.length).toBeGreaterThan(0);
    const bundle = done[0]!.bundle() as Obj;
    for (const [half, page] of [
      ["verified", "pass"],
      ["verified", null],
      [null, null],
    ] as const)
      expect(
        await moodWith(bundle, (m) => {
          m["counterparty_half"] = half;
          m["counterparty_half_page"] = page;
        }),
      ).toBe(UNCHECKED);
  });
});
