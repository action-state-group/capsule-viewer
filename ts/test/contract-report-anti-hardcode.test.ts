// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom
/**
 * The anti-hardcode test of the receipt view-model note's section 5 (docs/design/receipt-view-model.md) for the
 * contract report (capsule-viewer#533, family 3; docs/design/one-viewer.md section 2.2, point 3): on every golden
 * case of the report, every toggle open, each visible text node of the card's regions is a wording-pack word or
 * a value read from its source, and each value resolves (helpers/contract-report-adapter.ts). The traversal is
 * receipt-anti-hardcode.ts's.
 *
 * While the tagging is under way the cases still hold untagged nodes: contract-report-anti-hardcode.known.json
 * holds the number of problems each has, and the number must be exact (a fix lowers it; nothing new hides behind
 * it). UPDATE_KNOWN=1 rewrites it.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { renderEvidenceGraph } from "../src/browser.js";
import {
  DEFAULT_PACKS,
  contractReportWords,
  markWords,
  wordsOf,
  type ContractReportGrouping,
  type Words,
} from "../src/contract-report-wording.js";
import { expandMarksIn } from "../src/report-marks.js";
import { check } from "./helpers/receipt-anti-hardcode.js";
import { reportAdapter } from "./helpers/contract-report-adapter.js";
import {
  CASES,
  audiencePack,
  inlinePack,
  sealed,
  type Case,
} from "./helpers/contract-report-cases.js";
import { FIXED_TRUST } from "./helpers/contract-report-page-vectors.js";

const GROUPING: Readonly<Record<string, ContractReportGrouping>> = {
  "outcome-report": "lines",
  compliance: "groups",
  "contract-report": "generic",
};
const KNOWN = resolve(
  process.cwd(),
  "test",
  "contract-report-anti-hardcode.known.json",
);
const write = process.env.UPDATE_KNOWN === "1";

/** A problem with a value's source: what part 3b tags (the known counts). Any other is a word's, and fails at once. */
const VALUE_PROBLEM = /has no source|^unmarked text|^unresolved|^a value node/u;

type Drawn = {
  regions: Element[];
  inputs: { bundle: unknown; words: Words };
};

async function drawn(c: Case): Promise<Drawn> {
  const wording =
    c.audience !== undefined
      ? audiencePack(c.audience)
      : c.layer !== undefined
        ? inlinePack(c.layer)
        : undefined;
  const bundle = await sealed(c);
  const root = document.createElement("main");
  await renderEvidenceGraph(bundle, root, undefined, {
    trust: FIXED_TRUST,
    ...(wording !== undefined ? { wording } : {}),
  });
  for (;;) {
    const closed = [...root.querySelectorAll("details")].filter((d) => !d.open);
    if (closed.length === 0) break;
    for (const d of closed) {
      d.open = true;
      d.dispatchEvent(new Event("toggle"));
    }
  }
  const words = await contractReportWords(GROUPING[c.page]!, wording, {
    singleContract: true,
  });
  return {
    regions: [...root.querySelectorAll(`[data-page="${c.page}"]`)],
    inputs: { bundle, words },
  };
}

const problemsIn = (d: Drawn): string[] =>
  d.regions.flatMap((region) =>
    check(region, d.inputs, { ...d.inputs.words.entries }, reportAdapter()).map(
      (p) => `${p.what} @ ${p.at}`,
    ),
  );

const cases = CASES.filter((c) => c.page in GROUPING);

describe("every contract report case: each text node is a pack word or a value read from its source", () => {
  const counts: Record<string, number> = {};
  for (const c of cases)
    it(
      c.name,
      async () => {
        const problems = problemsIn(await drawn(c));
        // Every word carries its key and its template already: only values wait for their sources (3b).
        expect(problems.filter((p) => !VALUE_PROBLEM.test(p))).toEqual([]);
        counts[c.name] = problems.length;
        if (write) return;
        const known = JSON.parse(readFileSync(KNOWN, "utf8")) as Record<
          string,
          number
        >;
        expect(counts[c.name]).toBe(known[c.name] ?? 0);
      },
      120_000,
    );
  if (write)
    it("writes the known counts", () => {
      writeFileSync(
        KNOWN,
        JSON.stringify(
          Object.fromEntries(Object.entries(counts).filter(([, n]) => n > 0)),
          null,
          2,
        ) + "\n",
      );
    });
});

describe("the check refuses a word that is not the pack's", () => {
  const c = cases.find((x) => x.name === "generic")!;
  const pack = (d: Drawn): Element[] =>
    d.regions.flatMap((r) => [
      ...r.querySelectorAll('[data-src="pack"]:not([data-ph])'),
    ]);

  it("a word under another key of the pack", async () => {
    const d = await drawn(c);
    const nodes = pack(d);
    const a = nodes[0]!;
    const b = nodes.find(
      (n) =>
        n.getAttribute("data-key") !== a.getAttribute("data-key") &&
        n.textContent !== a.textContent,
    )!;
    a.setAttribute("data-key", b.getAttribute("data-key")!);
    expect(
      problemsIn(d).filter((p) => !VALUE_PROBLEM.test(p)).length,
    ).toBeGreaterThan(0);
  });

  it("a word under a key the pack does not hold", async () => {
    const d = await drawn(c);
    pack(d)[0]!.setAttribute("data-key", "no.such.key");
    expect(problemsIn(d).join("\n")).toContain("is not in the pack");
  });

  it("a word replaced by its own text, unmarked", async () => {
    const d = await drawn(c);
    const node = pack(d)[0]!;
    const text = node.textContent ?? "";
    node.replaceWith(node.ownerDocument.createTextNode(text));
    expect(problemsIn(d).join("\n")).toContain(
      `unmarked text ${JSON.stringify(text)}`,
    );
  });
});

describe("a section 3 word is shown as its layer wrote it, with its key", () => {
  it("braces in a host's row label are text, and the word keeps its key", () => {
    const w: Words = markWords(
      wordsOf(
        DEFAULT_PACKS.generic,
        {
          pack: {
            ...DEFAULT_PACKS.generic,
            id: "test/braces@1",
            entries: {
              ...DEFAULT_PACKS.generic.entries,
              "row.req-1.label": "Check {customer}",
            },
          },
        },
        { singleContract: true },
      ),
    );
    const p = document.createElement("p");
    p.textContent = w.row("req-1", "label") ?? "";
    expandMarksIn(p);
    expect(p.querySelector('[data-src="pack"]')?.getAttribute("data-key")).toBe(
      "row.req-1.label",
    );
    expect(p.textContent).toBe("Check {customer}");
    expect(
      check(p, { bundle: {}, words: w }, { ...w.entries }, reportAdapter()),
    ).toEqual([]);
  });
});
