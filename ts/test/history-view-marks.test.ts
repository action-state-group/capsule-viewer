// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
// The History drawer's pack words carry their key (capsule-viewer#533, 2a):
// the keys are on the page, a mark character in model text is plain text, and
// the footer sentence keeps its key after the times are put in the reader's zone.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { ESC, MK, escapeMarks, expandMarked } from "../src/history-marks.js";
import {
  historyViewDocument,
  historyViewHtml,
  renderHistoryView,
} from "../src/history-view.js";
import { unmarkHtml } from "./helpers/unmark-html.js";

type Json = Record<string, unknown>;
const here = dirname(fileURLToPath(import.meta.url));
const cases = (
  JSON.parse(
    readFileSync(join(here, "../../vectors/history-view/cases.json"), "utf8"),
  ) as { cases: Record<string, Json> }
).cases;
const named = (name: string): Json =>
  JSON.parse(JSON.stringify(cases[name])) as Json;

const page = (html: string): Element => {
  const d = document.createElement("div");
  d.innerHTML = html;
  return d;
};

describe("pack-word keys", () => {
  it("every pack word is a data element with its key, and no mark leaks", () => {
    const html = historyViewHtml(named("card-yours"));
    const words = page(html).querySelectorAll('data[data-src="pack"]');
    expect(words.length).toBeGreaterThan(10);
    for (const w of words) expect(w.getAttribute("data-key")).toMatch(/^\S+$/u);
    expect(html).not.toMatch(/[﷐-﷛]/u);
  });

  it("a placeholder carries its name", () => {
    const html = historyViewHtml(named("card-yours"));
    expect(page(html).querySelectorAll("data[data-ph]").length).toBeGreaterThan(
      0,
    );
  });

  it("the page without its marks has no mark element", () => {
    const html = historyViewDocument(named("card-yours"));
    expect(unmarkHtml(html)).not.toContain("<data");
  });
});

describe("mark characters in model text", () => {
  it("a holder name that holds mark characters is drawn as that text, never as marks", () => {
    const name = `A${MK.sep}B${MK.word}x"><img src=x onerror=1>${MK.wordEnd}${ESC}`;
    const input = named("card-theirs");
    (input["holder"] as Json)["name"] = name;
    const html = historyViewHtml(input);
    const root = page(html);
    expect(root.querySelector("img")).toBeNull();
    expect(root.textContent).toContain(name);
    expect(html).not.toContain("<img");
  });

  it("escapeMarks and expandMarked round-trip a string made of mark characters", () => {
    const text = `${MK.word}${MK.sep}${MK.val}${ESC}1`;
    expect(expandMarked(escapeMarks(text))).toEqual([text]);
  });
});

describe("the footer keeps its key in the reader's zone", () => {
  it("renders card.footer.local as a pack word after localTimes", () => {
    const container = document.createElement("div");
    expect(
      renderHistoryView(named("card-yours"), container, undefined, {
        localTime: true,
      }),
    ).toBe(true);
    const word = container.querySelector(
      '[data-history="times"] data[data-src="pack"]',
    );
    expect(word?.getAttribute("data-key")).toBe("card.footer.local");
    expect(word?.textContent).toBe("Times are in your time zone.");
  });
});
