// SPDX-License-Identifier: Apache-2.0
// The History page's trust glyph (capsule-viewer#1285): the ball by the Checks heading, on the same facts as its rows.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { historyViewHtml, renderHistoryView } from "../src/history-view.js";

type Json = Record<string, unknown>;
const here = dirname(fileURLToPath(import.meta.url));
const cases = (
  JSON.parse(
    readFileSync(join(here, "../../vectors/history-view/cases.json"), "utf8"),
  ) as { cases: Record<string, Json> }
).cases;

const mesh = (status: "pass" | "fail"): Json => ({
  ...structuredClone(cases["mesh-peers"]!),
  checked: { where: "page", by: "the host" },
  rows: [],
  checks: [
    { id: "witness", status },
    { id: "readable", status },
  ],
});

const glyphs = (input: Json, entry: "static" | "dom"): string[] => {
  const doc = new JSDOM("<body><div id=r></div></body>").window.document;
  const host = doc.getElementById("r")!;
  if (entry === "static") host.innerHTML = historyViewHtml(input);
  else expect(renderHistoryView(input, host)).toBe(true);
  return [
    ...host.querySelectorAll<HTMLElement>(
      '[data-section="trust"] > .cvh-trust-line [data-trust-glyph]',
    ),
  ].map((n) => n.dataset.trustGlyph!);
};

describe("a History page's trust glyph", () => {
  for (const entry of ["static", "dom"] as const) {
    it(`${entry}: a failed check is conflicting, never a fixed mark`, () => {
      expect(glyphs(mesh("fail"), entry)).toEqual(["conflicting"]);
    });
    it(`${entry}: checks that pass with no witness receipt on the chain are incomplete, not sealed`, () => {
      expect(glyphs(mesh("pass"), entry)).toEqual(["incomplete"]);
    });
  }
});
