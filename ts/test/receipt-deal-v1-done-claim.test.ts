// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
/**
 * The "Done" line claims only what the page checked (capsule-viewer#742): "both sides say the same" rests on the other
 * side's records, so where this page did not check the other side's half itself, the line says "reported, not checked
 * here", the words the Both sides signed badge uses; where it did, the line is the plain one.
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
  it("every fixture page that draws Done with a half this page did not check says so, in the badge's words", async () => {
    let seen = 0;
    for (const f of FIXTURES) {
      const root = await drawPage(f, null);
      const mood = root.querySelector('[data-mood="done"]');
      if (mood === null) continue;
      seen++;
      // The Both sides signed stamp is passed only where this page checked the other side's half itself.
      const passed =
        root.querySelector(".cv-rcpt-circle--passed .cv-rcpt-circle__label")
          ?.textContent === "Both sides signed";
      expect(mood.textContent, f.name).toBe(passed ? PLAIN : UNCHECKED);
    }
    expect(seen).toBeGreaterThan(0);
  });

  it("the same copy says the plain line when this page checked the other side's half, and the qualified one when it did not", async () => {
    const done = [];
    for (const x of FIXTURES)
      if ((await drawPage(x, null)).querySelector('[data-mood="done"]'))
        done.push(x);
    expect(done.length).toBeGreaterThan(0);
    const bundle = done[0]!.bundle() as Obj;
    const checked = await moodWith(bundle, (m) => {
      m["counterparty_half"] = "verified";
      m["counterparty_half_page"] = "pass";
    });
    const reported = await moodWith(bundle, (m) => {
      m["counterparty_half"] = "verified";
      m["counterparty_half_page"] = null;
    });
    const none = await moodWith(bundle, (m) => {
      m["counterparty_half"] = null;
      m["counterparty_half_page"] = null;
    });
    expect(checked).toBe(PLAIN);
    expect(reported).toBe(UNCHECKED);
    expect(none).toBe(UNCHECKED);
  });
});
