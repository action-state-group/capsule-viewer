// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// capsule-viewer#1454 F6, #1457 F11: a contract report names its browser tab
// for the report, not "Evidence Graph"; a title the producer chose stays.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { renderEvidenceGraph } from "./helpers/eu-pack.js";
import { makeCaseSet } from "./helpers/case-set.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

type Obj = Record<string, unknown>;
const testdata = (name: string): Obj =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), "test", "testdata", name), "utf8"),
  ) as Obj;

afterEach(() => {
  document.body.replaceChildren();
  document.title = "";
});

async function draw(title: string): Promise<string> {
  document.title = title;
  const { bundle } = await sealEvidenceBundle(
    testdata("compliance-bundle.json"),
  );
  const root = document.body.appendChild(document.createElement("main"));
  await renderEvidenceGraph(bundle, root);
  return document.title;
}

describe("the tab names the report (#1454 F6, #1457 F11)", () => {
  it("replaces the emitter's default title with the report's heading", async () => {
    const title = await draw("Evidence Graph");
    expect(title).not.toBe("Evidence Graph");
    expect(title.length).toBeGreaterThan(3);
  });

  it("keeps a title the producer chose", async () => {
    expect(await draw("Monthly compliance, June")).toBe(
      "Monthly compliance, June",
    );
  });
});

describe("the tab carries the heading the page draws (#1454 F6, #1457 F11)", () => {
  async function drawCaseSet(title: string | undefined): Promise<string> {
    const source = testdata("outcome-report-bundle.json");
    makeCaseSet(source, { from: "2025-06-01", to: "2025-06-30" });
    if (title !== undefined)
      (source.extensions as Obj)["presentation/v1"] = { title };
    const { bundle } = await sealEvidenceBundle(source);
    document.title = "Evidence Graph";
    const root = document.body.appendChild(document.createElement("main"));
    await renderEvidenceGraph(bundle, root);
    return document.title;
  }

  it("a case set with its own header title is named by that title", async () => {
    expect(await drawCaseSet("Airline support")).toBe("Airline support");
  });

  it("a case set without one is named by its report's heading", async () => {
    const tab = await drawCaseSet(undefined);
    expect(tab).not.toBe("Evidence Graph");
    expect(document.querySelector("h1.inv-title")?.textContent?.trim()).toBe(
      tab,
    );
  });
});
