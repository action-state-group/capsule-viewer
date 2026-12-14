// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
// The owner's deals page from a card (capsule-viewer#843): every combination the result classifier takes, with the expected
// result written out by hand, not computed. The rule is the demo page's `_result` (evidencebook-skills demo/ard/pages.py)
// over each term row the holder owes, SH 11.3's order for several rows, and Sherlock2's ruling on the other side's term:
// their term ruled not met went the holder's way; ruled met leaves the deal open only while the holder's own term is open,
// and once it is final the deal takes that result. A holder term that is itself ruled ignores a ruling on the other side's.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { JSDOM } from "jsdom";
import { jcs } from "@action-state-group/agent-action-capsule";
import { check } from "./helpers/receipt-anti-hardcode.js";
import { HISTORY_WORDS, historyAdapter } from "./helpers/history-adapter.js";
import {
  historyViewHtml,
  renderHistoryView,
  sha256Hex,
} from "../src/history-view.js";

type Json = Record<string, unknown>;
const here = dirname(fileURLToPath(import.meta.url));
const cases = (
  JSON.parse(
    readFileSync(
      join(here, "..", "..", "vectors/history-view/cases.json"),
      "utf8",
    ),
  ) as { cases: Record<string, Json> }
).cases;
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v)) as T;

function withRows(rows: Json[]): Json {
  const input = { ...clone(cases["card-yours"]!), page: "deals" } as Json;
  const m = input["machine"] as {
    text: string;
    verify: { bundle_digest: string };
  };
  const doc = JSON.parse(m.text) as {
    extensions: Record<string, { deals: { deal: string; rows: Json[] }[] }>;
  };
  doc.extensions["x-standard-history/v0"]!.deals.find(
    (x) => x.deal === "deal-302",
  )!.rows = rows;
  m.text = new TextDecoder().decode(jcs(doc));
  m.verify.bundle_digest = sha256Hex(m.text);
  return input;
}
const resultsOf = (input: Json): string[] => {
  const div = document.createElement("div");
  expect(renderHistoryView(input, div)).toBe(true);
  return [...div.querySelectorAll('[data-history="row"]')]
    .map((r) => r.getAttribute("data-result") ?? "")
    .sort();
};
const base = resultsOf(
  withRows([{ owed_by: "holder", status: "agreed", value: "met" }]),
);
/** The result of deal-302: the one row result the page has beyond the base page's, else the base's own (met). */
function resultOf(rows: Json[]): string {
  const got = resultsOf(withRows(rows));
  const rest = [...base];
  const extra: string[] = [];
  for (const g of got) {
    const i = rest.indexOf(g);
    if (i >= 0) rest.splice(i, 1);
    else extra.push(g);
  }
  // The deal's row must still be there: the page has the same rows as the base page, one of them changed or none.
  expect(got.length).toBe(base.length);
  expect(extra.length).toBeLessThanOrEqual(1);
  return extra[0] ?? "met";
}
const marksResolve = (rows: Json[]): string[] => {
  const input = withRows(rows);
  const region = new JSDOM(historyViewHtml(input)).window.document.body;
  return check(region, { input }, HISTORY_WORDS, historyAdapter()).map(
    (p) => `${p.what} @ ${p.at}`,
  );
};

type Own = [status: string, value: string | undefined, remedy?: string];
// [the holder's own row, result alone, with their term ruled met, with their term ruled not met]
const OWN: [Own, string, string, string][] = [
  [["agreed", "met"], "met", "met", "ruled_for_holder"],
  [["agreed", "not_met"], "not_met", "not_met", "ruled_for_holder"],
  [["uncontested", "met"], "met", "met", "ruled_for_holder"],
  [["uncontested", "not_met"], "not_met", "not_met", "ruled_for_holder"],
  [["agreed_so_far", "met"], "open", "open", "ruled_for_holder"],
  [["agreed_so_far", "not_met"], "not_met", "not_met", "ruled_for_holder"],
  [["waiting", undefined], "open", "open", "ruled_for_holder"],
  [["waiting", "met"], "open", "open", "ruled_for_holder"],
  [["waiting", "not_met"], "open", "open", "ruled_for_holder"],
  [["in_dispute", undefined], "open", "open", "ruled_for_holder"],
  [["in_disagreement", undefined], "open", "open", "ruled_for_holder"],
  [["not_due", undefined], "open", "open", "ruled_for_holder"],
  [
    ["no_statement", undefined],
    "not_evaluable",
    "not_evaluable",
    "ruled_for_holder",
  ],
  [
    ["not_reached", undefined],
    "not_evaluable",
    "not_evaluable",
    "ruled_for_holder",
  ],
  // a holder term that is ruled keeps its own result whatever is ruled on the other side
  [["ruled", "met"], "met", "met", "met"],
  [["ruled", "not_met"], "ruled_not_met", "ruled_not_met", "ruled_not_met"],
  [
    ["ruled", "met", "not_honoured"],
    "ruled_not_met",
    "ruled_not_met",
    "ruled_not_met",
  ],
];
const row = (o: Own): Json => ({
  owed_by: "holder",
  status: o[0],
  ...(o[1] === undefined ? {} : { value: o[1] }),
  ...(o[2] === undefined ? {} : { remedy: o[2] }),
});
const theirs = (status: string, value?: string): Json => ({
  owed_by: "counterparty",
  status,
  ...(value === undefined ? {} : { value }),
});

describe("the owner page's result, every combination (#843)", () => {
  it.each(OWN)("the holder's own row %j alone says %s", (o, alone) => {
    expect(resultOf([row(o)])).toBe(alone);
  });

  it.each(OWN)(
    "the holder's own row %j beside their term ruled met: %#",
    (o, _a, met) => {
      expect(resultOf([row(o), theirs("ruled", "met")])).toBe(met);
      expect(resultOf([theirs("ruled", "met"), row(o)])).toBe(met);
    },
  );

  it.each(OWN)(
    "the holder's own row %j beside their term ruled not met: %#",
    (o, _a, _m, notMet) => {
      expect(resultOf([row(o), theirs("ruled", "not_met")])).toBe(notMet);
    },
  );

  it.each(OWN)(
    "their term not ruled and not in doubt changes nothing (%j): %#",
    (o, alone) => {
      for (const t of [
        theirs("agreed", "met"),
        theirs("agreed", "not_met"),
        theirs("not_due"),
        theirs("not_reached"),
        theirs("uncontested", "met"),
      ])
        expect(resultOf([row(o), t])).toBe(alone);
    },
  );

  // SH 11.3 reads every row of the deal: a row of theirs in dispute, in disagreement, with no statement or waiting and not met
  // makes the deal undecided, unless a final unmet row of the holder's own comes first (an adverse ruling on it included).
  it.each(OWN)(
    "their term in doubt (%j): the deal is open unless the holder's own row is final unmet: %#",
    (o, alone) => {
      const final = ["not_met", "ruled_not_met"].includes(alone);
      // an unmet agreed_so_far row counts only while nothing else says the deal is undecided
      const want = final && o[0] !== "agreed_so_far" ? alone : "open";
      for (const t of [
        theirs("in_dispute"),
        theirs("in_disagreement"),
        theirs("no_statement"),
        theirs("waiting", "not_met"),
      ])
        expect(resultOf([row(o), t])).toBe(want);
    },
  );

  it("several rows of the holder's own go in SH 11.3's order: a final unmet row first, then a row still open, then one not judged, else met", () => {
    const r = (...o: Own[]) => resultOf(o.map(row));
    // a final unmet row beats an open one and a met one, whatever the order
    expect(r(["agreed", "met"], ["agreed", "not_met"])).toBe("not_met");
    expect(r(["agreed", "not_met"], ["in_dispute", undefined])).toBe("not_met");
    expect(r(["in_dispute", undefined], ["agreed", "not_met"])).toBe("not_met");
    expect(r(["ruled", "met"], ["agreed", "not_met"])).toBe("not_met");
    expect(r(["ruled", "not_met"], ["agreed", "met"])).toBe("ruled_not_met");
    // an open row beats a met one and one not judged
    expect(r(["agreed", "met"], ["not_due", undefined])).toBe("open");
    expect(r(["no_statement", undefined], ["in_dispute", undefined])).toBe(
      "open",
    );
    expect(r(["agreed_so_far", "not_met"], ["agreed", "met"])).toBe("not_met");
    // SH 11.3: an unmet agreed_so_far row counts only when no row says the deal is undecided
    expect(r(["agreed_so_far", "not_met"], ["in_dispute", undefined])).toBe(
      "open",
    );
    expect(r(["agreed_so_far", "not_met"], ["no_statement", undefined])).toBe(
      "open",
    );
    expect(r(["agreed_so_far", "not_met"], ["waiting", "not_met"])).toBe(
      "open",
    );
    expect(r(["agreed_so_far", "not_met"], ["not_due", undefined])).toBe(
      "not_met",
    );
    // one not judged beats a met one
    expect(r(["agreed", "met"], ["no_statement", undefined])).toBe(
      "not_evaluable",
    );
    expect(r(["not_reached", undefined], ["agreed", "met"])).toBe(
      "not_evaluable",
    );
    expect(r(["agreed", "met"], ["uncontested", "met"])).toBe("met");
    // both of the holder's rows ruled: the other side's ruling is ignored
    expect(
      resultOf([
        row(["ruled", "met"]),
        row(["ruled", "met"]),
        theirs("ruled", "not_met"),
      ]),
    ).toBe("met");
    // two rulings on the other side, in either order, give the same result
    expect(
      resultOf([
        row(["not_due", undefined]),
        theirs("ruled", "met"),
        theirs("ruled", "not_met"),
      ]),
    ).toBe("ruled_for_holder");
    expect(
      resultOf([
        theirs("ruled", "not_met"),
        theirs("ruled", "met"),
        row(["not_due", undefined]),
      ]),
    ).toBe("ruled_for_holder");
  });

  it("a deal with no row of the holder's own cannot be judged", () => {
    expect(resultOf([theirs("agreed", "met")])).toBe("not_evaluable");
    expect(resultOf([theirs("ruled", "met")])).toBe("not_evaluable");
  });

  it("the ruled-met line and the holder's own line are said as the ruling says", () => {
    // The text and own-term line of deal-302's row alone: the row the page has beyond the base page's.
    const rowTexts = (input: Json): { text: string; term?: string }[] => {
      const div = document.createElement("div");
      renderHistoryView(input, div);
      return [...div.querySelectorAll('[data-history="row"]')].map((r) => ({
        text: r.textContent ?? "",
        ...(r.querySelector("[data-term]") === null
          ? {}
          : { term: r.querySelector("[data-term]")!.textContent ?? "" }),
      }));
    };
    const baseRows = rowTexts(
      withRows([{ owed_by: "holder", status: "agreed", value: "met" }]),
    ).map((r) => r.text);
    const text = (rows: Json[]): { all: string; term: string | undefined } => {
      const rest = [...baseRows];
      const extra = rowTexts(withRows(rows)).filter((r) => {
        const i = rest.indexOf(r.text);
        if (i >= 0) {
          rest.splice(i, 1);
          return false;
        }
        return true;
      });
      expect(extra).toHaveLength(1);
      return { all: extra[0]!.text, term: extra[0]!.term };
    };
    // the holder's own term open: their ruling and, beneath it, the holder's own line
    const open = text([row(["not_due", undefined]), theirs("ruled", "met")]);
    expect(open.all).toContain("Ruled: their side's term met");
    expect(open.term).toBe("Nothing is due yet");
    // the holder's own term final: their ruling, no line beneath
    for (const o of [
      ["agreed", "met"],
      ["agreed", "not_met"],
    ] as Own[]) {
      const f = text([row(o), theirs("ruled", "met")]);
      expect(f.all).toContain("Ruled: their side's term met");
      expect(f.term).toBeUndefined();
    }
    // an adverse ruling on the holder's own term keeps their ruling beside it, and no line of the holder's own beneath
    const adverse = text([row(["ruled", "not_met"]), theirs("ruled", "met")]);
    expect(adverse.all).toContain("Ruled: your side's term not met");
    expect(adverse.all).toContain("Ruled: their side's term met");
    // the same with another term of the holder's still open, in either order
    for (const rows of [
      [
        row(["ruled", "not_met"]),
        row(["not_due", undefined]),
        theirs("ruled", "met"),
      ],
      [
        theirs("ruled", "met"),
        row(["not_due", undefined]),
        row(["ruled", "not_met"]),
      ],
    ]) {
      const t = text(rows);
      expect(t.all).toContain("Ruled: your side's term not met");
      expect(t.all).toContain("Ruled: their side's term met");
      // beside the adverse line, their ruling; not the holder's own open term
      expect(t.term).toBe("Ruled: their side's term met");
      expect(t.all).not.toContain("not due yet");
    }
    // the main line is the holder's own adverse ruling whatever the order of the rows
    for (const rows of [
      [row(["ruled", "not_met"]), theirs("ruled", "not_met")],
      [theirs("ruled", "not_met"), row(["ruled", "not_met"])],
    ]) {
      const t = text(rows).all;
      expect(t).toContain("Ruled: your side's term not met");
      expect(t).not.toContain("their side's term not met");
    }
    // a ruling that held the term met with a remedy not honoured says both, and counts against the holder
    const notHonoured = text([row(["ruled", "met", "not_honoured"])]);
    expect(notHonoured.all).toContain("Ruled: your side's term met");
    expect(notHonoured.all).toContain("remedy not made in time");
    expect(notHonoured.all).not.toContain("Met: every term ended as met");
    expect(
      text([
        row(["ruled", "met", "not_honoured"]),
        row(["not_due", undefined]),
        theirs("ruled", "met"),
      ]).all,
    ).toContain("Ruled: their side's term met");
    // a holder term that cannot be judged keeps their ruling too
    expect(
      text([row(["no_statement", undefined]), theirs("ruled", "met")]).all,
    ).toContain("Ruled: their side's term met");
  });

  it("every page of these combinations has marks that resolve against the input", () => {
    for (const [o] of OWN)
      for (const t of [
        [],
        [theirs("ruled", "met")],
        [theirs("ruled", "not_met")],
        [theirs("agreed", "met")],
      ])
        expect(marksResolve([row(o), ...t])).toEqual([]);
  });

  // Every pair of the holder's own row states, in both orders, with each ruling overlay on the other side before and after
  // them: the result and the facts the row's text states, from the hand-written rules above (the product the tables above
  // sample).
  it("every pair of the holder's own rows with every overlay: result and row text", () => {
    const own = OWN.map(([o]) => o);
    const overlays: [string, Json[]][] = [
      ["none", []],
      ["met", [theirs("ruled", "met")]],
      ["not_met", [theirs("ruled", "not_met")]],
      ["both", [theirs("ruled", "met"), theirs("ruled", "not_met")]],
      ["doubt", [theirs("in_dispute")]],
      ["doubt+met", [theirs("in_dispute"), theirs("ruled", "met")]],
      ["doubt+not_met", [theirs("no_statement"), theirs("ruled", "not_met")]],
    ];
    const OPEN = [
      "agreed_so_far",
      "in_dispute",
      "in_disagreement",
      "waiting",
      "not_due",
    ];
    const unspoken = ["no_statement", "not_reached"];
    const rowTexts = (
      input: Json,
    ): { text: string; term?: string; result: string }[] => {
      const div = document.createElement("div");
      renderHistoryView(input, div);
      return [...div.querySelectorAll('[data-history="row"]')].map((r) => ({
        text: r.textContent ?? "",
        result: r.getAttribute("data-result") ?? "",
        ...(r.querySelector("[data-term]") === null
          ? {}
          : { term: r.querySelector("[data-term]")!.textContent ?? "" }),
      }));
    };
    const baseRows = rowTexts(
      withRows([{ owed_by: "holder", status: "agreed", value: "met" }]),
    ).map((r) => r.text);
    const problems: string[] = [];
    for (let a = 0; a < own.length; a++)
      for (let b = a; b < own.length; b++)
        for (const [oname, ov] of overlays)
          for (const after of [true, false])
            for (const swap of a === b ? [false] : [true, false]) {
              const mine =
                a === b
                  ? [own[a]!]
                  : swap
                    ? [own[b]!, own[a]!]
                    : [own[a]!, own[b]!];
              const rows = [
                ...(after ? [] : ov),
                ...mine.map(row),
                ...(after ? ov : []),
              ];
              const label = `${JSON.stringify(mine)} + ${oname}${after ? " after" : " before"}`;
              const rest = [...baseRows];
              const extra = rowTexts(withRows(rows)).filter((r) => {
                const k = rest.indexOf(r.text);
                if (k >= 0) {
                  rest.splice(k, 1);
                  return false;
                }
                return true;
              });
              if (extra.length > 1) {
                problems.push(`${label}: ${extra.length} rows changed`);
                continue;
              }
              // The row the page has beyond the base page's, or deal-302 unchanged (met, no overlay text).
              const got = extra[0];
              // The hand-written rules.
              const ownRuled = mine.some((o) => o[0] === "ruled");
              const theirMet = ov.some((r) => r["value"] === "met");
              const theirNotMet = ov.some((r) => r["value"] === "not_met");
              const adverse = mine.some(
                (o) =>
                  o[0] === "ruled" &&
                  (o[1] === "not_met" || o[2] === "not_honoured"),
              );
              const ownNotMetRuled = mine.some(
                (o) => o[0] === "ruled" && o[1] === "not_met",
              );
              const finalUnmet = mine.some(
                (o) =>
                  ["agreed", "uncontested"].includes(o[0]) &&
                  o[1] === "not_met",
              );
              const isOpen = mine.some((o) => OPEN.includes(o[0]));
              const undecidedFirst = mine.some(
                (o) =>
                  ["in_disagreement", "in_dispute", "no_statement"].includes(
                    o[0],
                  ) ||
                  (o[0] === "waiting" && o[1] === "not_met"),
              );
              const theirDoubt = ov.some((r) =>
                ["in_disagreement", "in_dispute", "no_statement"].includes(
                  String(r["status"]),
                ),
              );
              const softUnmet = mine.some(
                (o) => o[0] === "agreed_so_far" && o[1] === "not_met",
              );
              const result =
                !ownRuled && theirNotMet
                  ? "ruled_for_holder"
                  : adverse
                    ? "ruled_not_met"
                    : finalUnmet ||
                        (softUnmet && !undecidedFirst && !theirDoubt)
                      ? "not_met"
                      : isOpen || (theirDoubt && !(theirMet && !ownRuled))
                        ? "open"
                        : mine.some((o) => unspoken.includes(o[0]))
                          ? "not_evaluable"
                          : "met";
              if (got === undefined) {
                // nothing differs from the base page: deal-302 is met and says nothing of a ruling
                if (result !== "met" || theirMet)
                  problems.push(`${label}: no row changed, expected ${result}`);
                continue;
              }
              if (got.result !== result)
                problems.push(
                  `${label}: data-result ${got.result}, expected ${result}`,
                );
              const text = got.text;
              const has = (t: string) => text.includes(t);
              const theirLine = "Ruled: their side's term met";
              if (
                result === "ruled_for_holder" &&
                !has("Ruled: their side's term not met")
              )
                problems.push(`${label}: expected their side's term not met`);
              if (result === "ruled_not_met") {
                const want = ownNotMetRuled
                  ? "Ruled: your side's term not met"
                  : "Ruled: your side's term met";
                if (!has(want)) problems.push(`${label}: expected ${want}`);
              }
              if (theirMet && result !== "ruled_for_holder" && !has(theirLine))
                problems.push(`${label}: lost ${theirLine}`);
              if (!theirMet && has(theirLine))
                problems.push(
                  `${label}: says ${theirLine} with no such ruling`,
                );
              // the term paragraph: the holder's own line while open, their ruling beside an adverse one, else none
              const wantTerm =
                theirMet && result !== "ruled_for_holder"
                  ? result === "open"
                    ? isOpen
                      ? "own"
                      : "none"
                    : result === "ruled_not_met"
                      ? "theirs"
                      : "none"
                  : "none";
              const termIs =
                got.term === undefined
                  ? "none"
                  : got.term === theirLine
                    ? "theirs"
                    : "own";
              if (wantTerm !== termIs)
                problems.push(
                  `${label}: term line ${termIs}, expected ${wantTerm}`,
                );
            }
    expect(problems).toEqual([]);
  });
});
