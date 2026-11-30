// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
// A History card someone received opens in the viewer as a page of its own (capsule-viewer#707, Sherlock2's ruling): through
// the page host's registration and open path, headed "History card" with the key that signed it in the receipt's short form,
// "Copy made for you" and never "Your private copy"; only a check that returned PASS counts as passed. A name belongs to the
// reader's own record (the input path's holder.name), never to the sealed card.
import { readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeAll, describe, expect, it } from "vitest";
import * as browser from "../src/browser.js";
import { renderHistoryView } from "../src/history-view.js";
import { setReaderWitnessPolicy } from "../src/reader-witnesses.js";
// @ts-expect-error a plain JS stand-in shared with the root js-tests
import { standInContext } from "../../js-tests/aacContext.js";

type Json = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..", "..");
const DATA = join(ROOT, "tests", "testdata", "standard-history");
const readJson = (path: string): Json =>
  JSON.parse(readFileSync(path, "utf8")) as Json;
const READER = readJson(join(DATA, "aac", "anchor-witness-v1.json")).policies
  .default;

/** Open a received card through the registry the page host uses, and draw its regions. */
async function open(
  dir: string,
  name: string,
): Promise<{ text: string; root: HTMLElement }> {
  const context = standInContext(readJson(join(dir, `${name}.bundle.json`)), {
    verify: readJson(join(dir, "verify", `${name}.json`)),
  });
  const resolution = await browser.resolvePresentation(context);
  expect(resolution.kind).toBe("module");
  const mod = (resolution as unknown as { module: any }).module; // eslint-disable-line @typescript-eslint/no-explicit-any
  const model = await mod.buildModel(context);
  const host = {
    L0: document.createElement("div"),
    L1: document.createElement("div"),
    L2: document.createElement("div"),
  };
  mod.render(model, host);
  const root = document.createElement("div");
  root.append(host.L0, host.L1, host.L2);
  return { text: (root.textContent ?? "").replace(/\s+/gu, " "), root };
}

// The page host registers the module once, as a page does.
beforeAll(() => {
  expect(browser.registerPresentation(browser.historyViewModule).status).toBe(
    "registered",
  );
});
afterEach(() => setReaderWitnessPolicy(null));

describe("a received History card opens as a page (#707)", () => {
  it("is headed 'History card' with the signing key's short form, and made for the reader", async () => {
    const { root, text } = await open(
      join(DATA, "witness"),
      "person-shared-witnessed",
    );
    expect(root.querySelector("h1")?.textContent).toBe("History card");
    expect(root.querySelector('[data-history="signer"]')?.textContent).toBe(
      "Signed by key …c6b5",
    );
    expect(text).toContain("Copy made for you");
    expect(text).not.toContain("Your private copy");
    // the sealed card names no one: no name is invented
    expect(root.querySelector("h1")?.textContent).not.toMatch(/·/u);
  });

  it("counts as passed only the checks that returned PASS: the card's own, not the witness without a trusted list", async () => {
    const { root, text } = await open(
      join(DATA, "witness"),
      "person-shared-witnessed",
    );
    const passed = [...root.querySelectorAll("li")]
      .map((li) => li.textContent ?? "")
      .filter((t) => t.startsWith("✓passed"));
    expect(passed.length).toBeGreaterThanOrEqual(5);
    expect(text).not.toContain("Snapshot recorded by");
    // a check this page did not run is not passed
    expect(text).toMatch(/not checked here: The counts recount/u);
  });

  it("draws the witness line only under the reader's trusted list", async () => {
    setReaderWitnessPolicy(READER);
    const { text } = await open(
      join(DATA, "witness"),
      "person-shared-witnessed",
    );
    expect(text).toContain(
      "Snapshot recorded by witness-a, a witness you accept",
    );
  });

  it("through the builder's input path the page names the holder from the reader's own record", () => {
    const cases = readJson(join(ROOT, "vectors", "history-view", "cases.json"))
      .cases as Json;
    const div = document.createElement("div");
    expect(renderHistoryView(cases["card-theirs"], div)).toBe(true);
    expect(div.querySelector("h1")?.textContent).toBe(
      "History · Alder Print Co.",
    );
    expect(div.textContent).toContain("Copy made for you");
    expect(div.textContent).not.toContain("Your private copy");
  });
});
