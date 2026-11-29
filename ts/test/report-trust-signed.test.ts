// SPDX-License-Identifier: BSD-3-Clause

// The trust section's records row over a signed checkpoint (#556, step C).
// A DOM built directly with jsdom rather than a whole-file environment
// override: under the jsdom environment the signed checkpoint's bytes come
// from another realm and the page cannot check them (as in
// report-witness-status.test.ts).

import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { expect, it } from "vitest";
import { renderEvidenceGraph } from "../src/browser.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

const { JSDOM } = createRequire(import.meta.url)("jsdom") as {
  JSDOM: new () => { window: Window & typeof globalThis };
};
const dom = new JSDOM();
globalThis.document = dom.window.document;
globalThis.HTMLElement = dom.window.HTMLElement;

type Obj = Record<string, unknown>;

const fixture = (name: string): Obj =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), "test", "testdata", name), "utf8"),
  ) as Obj;

for (const [card, file] of [
  ["outcome", "outcome-report-bundle.json"],
  ["EU", "compliance-bundle.json"],
] as const)
  it(`${card} card: a signed checkpoint over unsigned records is never shown as passed (the signatures claim is withheld)`, async () => {
    const { bundle } = await sealEvidenceBundle(fixture(file), {
      signCheckpoint: true,
    });
    const root = document.createElement("main");
    await renderEvidenceGraph(bundle, root);
    const records = root.querySelector(
      '[data-trust-row="producer-signatures"] .trust-state',
    )!;
    expect(records.getAttribute("data-state")).toBe("not-checked");
  });
