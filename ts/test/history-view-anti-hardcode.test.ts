// SPDX-License-Identifier: Apache-2.0
/**
 * The anti-hardcode test of the receipt view-model note's section 5
 * (docs/design/receipt-view-model.md) for the History view
 * (capsule-viewer#533; docs/design/one-viewer.md section 2.2, point 3): on
 * every History card and every row-view page the acceptance test lists, each
 * visible text node of the page's region is a wording-pack word or a value
 * read from its source, and each value resolves and says what its sources give
 * (helpers/history-adapter.ts). The traversal is receipt-anti-hardcode.ts's.
 *
 * The drawer builds its lines as strings, so it marks its words and values
 * with the noncharacters of src/history-marks.ts, which `el()` turns into the
 * `data` nodes this test reads.
 */
import { JSDOM } from "jsdom";
import { describe, expect, it } from "vitest";
import { DEALING_WORDING } from "../src/dealing-wording.js";
import { HISTORY_VIEW_WORDING } from "../src/history-view.js";
import { check } from "./helpers/receipt-anti-hardcode.js";
import { HISTORY_WORDS, historyAdapter } from "./helpers/history-adapter.js";
import { allPages, type PageCase } from "./helpers/one-viewer-pages.js";

const ENTRIES = new Set([
  "History card",
  "historyViewDocument",
  "historyViewHtml",
]);

type Drawn = { page: PageCase; region: Element };

const regionOf = (html: string, selector: string): Element => {
  return new JSDOM(html).window.document.querySelector(selector)!;
};

const problemsOf = (d: Drawn): string[] =>
  check(d.region, { input: d.page.input }, HISTORY_WORDS, historyAdapter()).map(
    (p) => `${p.what} @ ${p.at}`,
  );

const pages = (await allPages()).filter((p) => ENTRIES.has(p.entry));
const drawn = async (page: PageCase): Promise<Drawn> => ({
  page,
  region: regionOf(await page.html(), page.region),
});

describe("the History view's pages are in this test", () => {
  it("every entry point it names has pages", () => {
    for (const e of ENTRIES)
      expect(pages.filter((p) => p.entry === e).length, e).toBeGreaterThan(0);
  });

  it("the view's pack and the dealing pack share no key", () => {
    const dup = Object.keys(DEALING_WORDING.entries).filter((k) =>
      Object.hasOwn(HISTORY_VIEW_WORDING.entries, k),
    );
    expect(dup).toEqual([]);
  });
});

describe("every History page: each text node is a pack word or a value read from its source", () => {
  for (const page of pages)
    it(page.name, async () => {
      expect(problemsOf(await drawn(page))).toEqual([]);
    });
});

describe("the check refuses text that is not the pack's or the copy's, on the History pages", () => {
  const card = pages.find((p) => p.name.startsWith("History card /"))!;
  const rows = pages.find((p) => p.name.startsWith("historyViewHtml /"))!;

  for (const [label, page] of [
    ["a card", card],
    ["a row view", rows],
  ] as const) {
    it(`${label}: a value hardcoded in place of the one its source holds`, async () => {
      const d = await drawn(page);
      const node = Array.from(
        d.region.querySelectorAll('[data-src="field"][data-derive]'),
      ).find((n) => (n.textContent ?? "").length > 2)!;
      node.textContent = `${node.textContent ?? ""}!`;
      expect(problemsOf(d).join("\n")).toMatch(/derived|gives/);
    });

    it(`${label}: a pack line replaced by its own text, unmarked`, async () => {
      const d = await drawn(page);
      const node = d.region.querySelector('[data-src="pack"]:not([data-ph])')!;
      const text = node.textContent ?? "";
      node.replaceWith(d.region.ownerDocument.createTextNode(text));
      expect(problemsOf(d).join("\n")).toContain(
        `unmarked text ${JSON.stringify(text)}`,
      );
    });

    it(`${label}: a pack literal copied into the page under a forged key`, async () => {
      const d = await drawn(page);
      const nodes = Array.from(
        d.region.querySelectorAll('[data-src="pack"]:not([data-ph])'),
      );
      const [a, b] = [
        nodes[0]!,
        nodes.find(
          (n) =>
            n.getAttribute("data-key") !== nodes[0]!.getAttribute("data-key") &&
            n.textContent !== nodes[0]!.textContent,
        )!,
      ];
      a.setAttribute("data-key", b.getAttribute("data-key")!);
      expect(problemsOf(d).length).toBeGreaterThan(0);
    });

    it(`${label}: a word the pack does not hold`, async () => {
      const d = await drawn(page);
      const node = d.region.querySelector('[data-src="pack"]')!;
      node.setAttribute("data-key", "no.such.key");
      expect(problemsOf(d).join("\n")).toContain("is not in the pack");
    });

    it(`${label}: a value whose source does not resolve`, async () => {
      const d = await drawn(page);
      const node = d.region.querySelector('[data-src="field"][data-ptr]')!;
      node.setAttribute("data-ptr", "input:/no/such/member");
      expect(problemsOf(d).join("\n")).toContain("unresolved");
    });
  }
});
