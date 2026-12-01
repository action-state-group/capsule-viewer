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
  contractReportWords,
  type ContractReportGrouping,
} from "../src/contract-report-wording.js";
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

async function problemsOf(c: Case): Promise<string[]> {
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
  return [...root.querySelectorAll(`[data-page="${c.page}"]`)].flatMap(
    (region) =>
      check(
        region,
        { bundle, words },
        { ...words.entries },
        reportAdapter(),
      ).map((p) => `${p.what} @ ${p.at}`),
  );
}

const cases = CASES.filter((c) => c.page in GROUPING);

describe("every contract report case: each text node is a pack word or a value read from its source", () => {
  const counts: Record<string, number> = {};
  for (const c of cases)
    it(
      c.name,
      async () => {
        counts[c.name] = (await problemsOf(c)).length;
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
