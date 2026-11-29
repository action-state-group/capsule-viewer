// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
/**
 * The anti-hardcode test of the receipt view-model note's section 5
 * (docs/design/receipt-view-model.md) for the History view
 * (capsule-viewer#533; docs/design/one-viewer.md section 2.2, point 3): on
 * every vector case's page each visible text node is a wording-pack word or a
 * value read from its source, and each value resolves.
 *
 * The cases whose pages still hold untagged nodes are in
 * history-view-anti-hardcode.known.json, with the number of problems each has;
 * the number may only go down (the test fails when it is not exact, so a fix
 * lowers the file and nothing hides behind it). UPDATE_KNOWN=1 rewrites it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { DEALING_WORDING } from "../src/dealing-wording.js";
import { HISTORY_VIEW_WORDING, historyViewHtml } from "../src/history-view.js";
import { check } from "./helpers/receipt-anti-hardcode.js";
import { HISTORY_WORDS, historyAdapter } from "./helpers/history-adapter.js";

type Json = Record<string, unknown>;
const here = dirname(fileURLToPath(import.meta.url));
const cases = (
  JSON.parse(
    readFileSync(join(here, "../../vectors/history-view/cases.json"), "utf8"),
  ) as { cases: Record<string, Json> }
).cases;
const knownPath = join(here, "history-view-anti-hardcode.known.json");
const write = process.env.UPDATE_KNOWN === "1";

const problemsOf = (name: string): string[] => {
  let html: string;
  try {
    html = historyViewHtml(cases[name]);
  } catch {
    return []; // a refused case draws no page
  }
  const region = document.createElement("div");
  region.innerHTML = html;
  return check(
    region,
    { input: cases[name] },
    HISTORY_WORDS,
    historyAdapter(),
  ).map((p) => `${p.what} @ ${p.at}`);
};

describe("History view anti-hardcode", () => {
  it("the view's pack and the dealing pack share no key", () => {
    const dup = Object.keys(DEALING_WORDING.entries).filter((k) =>
      Object.hasOwn(HISTORY_VIEW_WORDING.entries, k),
    );
    expect(dup).toEqual([]);
  });

  const counts: Record<string, number> = {};
  for (const name of Object.keys(cases)) counts[name] = problemsOf(name).length;
  if (write)
    writeFileSync(
      knownPath,
      JSON.stringify(
        Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0)),
        null,
        2,
      ) + "\n",
    );
  const known = JSON.parse(readFileSync(knownPath, "utf8")) as Record<
    string,
    number
  >;

  for (const name of Object.keys(cases))
    it(`${name}: the untagged nodes are the known ones`, () => {
      expect(counts[name]).toBe(known[name] ?? 0);
    });
});
