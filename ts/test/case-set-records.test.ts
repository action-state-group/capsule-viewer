// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// capsule-viewer#906: the records footnote counts what the bundle carries, so
// a week built after its month from one shelf can carry more of the book's
// records, as headers only, than the month does. The footnote now says how
// many are shown and how many are headers only, and that the count follows
// the bundle, not the period.
//
// capsule-viewer#889, on the EU AI Act card: a --payloads none session names
// its case record as withheld and dates the sealing by the case record's own
// commit when no report does.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { renderEvidenceGraph } from "../src/browser.js";
import { recordSplit } from "../src/report-marks.js";
import {
  caseBundleId,
  conversationsOf,
  makeCaseSet,
} from "./helpers/case-set.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

type Obj = Record<string, unknown>;

const fixture = (name: string): Obj =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), "test", "testdata", name), "utf8"),
  ) as Obj;

/** One shelf's case-set bundle carrying `extra` more of the book's records as headers only (no disclosure). */
async function shelf(
  name: string,
  extra: number,
  committedAt?: (conversation: string) => string | undefined,
): Promise<{ bundle: Obj; caseDays: Record<string, string> }> {
  const source = fixture(name);
  const conversations = conversationsOf(source);
  makeCaseSet(source, { from: "2025-06-01", to: "2025-06-30" }, committedAt);
  for (let i = 0; i < extra; i++)
    (source.records as Obj[]).push({ capsule_id: `shelf-header-${i}` });
  const { bundle, ids } = await sealEvidenceBundle(source);
  const caseDays: Record<string, string> = {};
  for (const c of conversations) caseDays[ids[caseBundleId(c)]!] = "2025-06-03";
  return { bundle: bundle as Obj, caseDays };
}

async function render(bundle: Obj, options: Obj): Promise<HTMLElement> {
  const root = document.body.appendChild(document.createElement("main"));
  await renderEvidenceGraph(bundle, root, undefined, options);
  return root;
}

/** Open every toggle, a few rounds, so lazily built parts are drawn. */
function openAll(root: HTMLElement): HTMLElement {
  for (let round = 0; round < 4; round++)
    for (const d of root.querySelectorAll("details")) {
      if ((d as HTMLDetailsElement).open) continue;
      (d as HTMLDetailsElement).open = true;
      d.dispatchEvent(new Event("toggle"));
    }
  return root;
}

const SPLIT =
  /Of these records, this copy shows ([\d,]+) in full and carries ([\d,]+) as headers only, their contents withheld\. The count follows what the bundle carries, not the report's period, so a report of a shorter period can show more records\./u;

describe("the records footnote of a week and a month from one shelf (#906)", () => {
  for (const [page, file] of [
    ["the outcome page", "outcome-report-bundle.json"],
    ["the EU AI Act card", "compliance-bundle.json"],
  ] as const)
    it(`${page}: each bundle's footnote says how many records it shows and how many are headers only`, async () => {
      const month = await shelf(file, 3);
      const week = await shelf(file, 12);
      const counts: [number, number][] = [];
      for (const { bundle, caseDays } of [month, week]) {
        const split = recordSplit(bundle)!;
        const text = openAll(await render(bundle, { caseDays })).textContent!;
        const m = SPLIT.exec(text);
        expect(m).not.toBeNull();
        expect([m![1], m![2]]).toEqual([
          split.disclosed.toLocaleString(),
          split.headerOnly.toLocaleString(),
        ]);
        counts.push([split.disclosed, split.headerOnly]);
      }
      // One shelf: the same records shown, the week carrying more headers.
      expect(counts[0]![0]).toBe(counts[1]![0]);
      expect(counts[1]![1] - counts[0]![1]).toBe(9);
    });
});

describe("recordSplit", () => {
  it("counts a record disclosed only when its entry carries the record's input", () => {
    expect(
      recordSplit({
        records: [
          { capsule_id: "a" },
          { capsule_id: "b" },
          { capsule_id: "c" },
        ],
        disclosures: { a: { agent_input: {} }, b: {} },
      }),
    ).toEqual({ disclosed: 1, headerOnly: 2 });
  });

  it("says nothing when every record is disclosed, or the bundle has no records list", () => {
    expect(
      recordSplit({
        records: [{ capsule_id: "a" }],
        disclosures: { a: { agent_input: {} } },
      }),
    ).toBeUndefined();
    expect(recordSplit({ disclosures: {} })).toBeUndefined();
    expect(recordSplit(null)).toBeUndefined();
  });
});

describe("a --payloads none session on the EU AI Act card (#889)", () => {
  const FILE = "compliance-bundle.json";

  it("dates the sealing by its case record's commit and names that record as withheld", async () => {
    const { bundle, caseDays } = await shelf(
      FILE,
      0,
      () => "2025-07-01T10:18:07.23796Z",
    );
    const text = openAll(await render(bundle, { caseDays })).textContent!;
    expect(text).toContain(
      "2025-07-01, the day the case record was sealed; the judge's reports, which would date the judging, are withheld in this copy",
    );
    expect(text).toContain("(its contents are withheld in this copy)");
    expect(text).not.toContain("not stated by the reports");
  });

  it("a case record with no commit time names the record and invents no day", async () => {
    const { bundle, caseDays } = await shelf(FILE, 0);
    const text = openAll(await render(bundle, { caseDays })).textContent!;
    expect(text).not.toContain("the day the case record was sealed");
    expect(text).toContain("(its contents are withheld in this copy)");
  });

  it("without caseDays the session's sealed day is not taken from the case record", async () => {
    const { bundle } = await shelf(FILE, 0, () => "2025-07-01T10:18:07Z");
    const text = openAll(await render(bundle, {})).textContent!;
    expect(text).not.toContain("the day the case record was sealed");
  });
});
