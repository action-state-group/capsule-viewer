// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
/**
 * The receipt headline agrees with the rows below it (capsule-viewer#680, from Steven's ARD run of 2026-11-29): one
 * plain sentence built from who has spoken per term and whether the payment is recorded settled, never a tally, and no
 * "Due" or "not due" for a payment recorded as settled. The three receipts are the run's own pages (bundle and capsulectl
 * report, tests/testdata/ard-run); the variants edit the model the way the callout tests do.
 */
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { RECEIPT_CORE } from "../src/receipt-core.generated.js";
import { ARD_RUN, drawPage } from "./helpers/receipt-deal-v1-pages.js";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const core = RECEIPT_CORE as {
  createModule(
    kind: string,
    env: object,
  ): {
    buildModel(context: unknown): Promise<Obj>;
    render(model: unknown, host: object): void;
  };
};
const run = (name: string) => {
  const f = ARD_RUN.find((x) => x.name === `ard-run/${name}`);
  if (f === undefined) throw new Error(`no fixture ${name}`);
  return f;
};
const text = (e: Element | null): string =>
  (e?.textContent ?? "").replace(/\s+/gu, " ").trim();
const headline = (root: ParentNode): string =>
  text(root.querySelector("h2[data-headline]"));
const rowWords = (root: ParentNode): string[] =>
  [...root.querySelectorAll("[data-row-status]")].map((e) => text(e));
const tiles = (root: ParentNode): string[] =>
  [...root.querySelectorAll("[data-tile]")].map((e) => text(e));

/** A run fixture's model, edited by *edit*, drawn on the holder's own page. */
async function edited(name: string, edit: (m: Obj) => void): Promise<Element> {
  const bundle = run(name).bundle() as Obj;
  const mod = core.createModule("deal", {
    verification: () => ({ verifier: "test", outcome: "verified", checks: [] }),
    assurance: () => ({
      bundle_digest: "ab".repeat(32),
      witnesses: "withheld",
      countersignatures: [],
      report_checked: "pass",
    }),
  });
  const m = await mod.buildModel({
    bundle,
    records: (bundle["records"] as Obj[]).map((r) => r["capsule_id"]),
    resolvedDisclosures: new Map(),
    root: null,
    completeness: { memberships: {} },
  });
  edit(m);
  const host = {
    L0: document.createElement("div"),
    L1: document.createElement("div"),
    L2: document.createElement("div"),
    depth: "L2",
  };
  mod.render(m, host);
  const both = document.createElement("div");
  both.append(host.L0, host.L2);
  return both;
}

describe("the run's three receipts say what their rows say", () => {
  it("the ruled deal: the ruling is the headline, the paid term reads 'Payment recorded', no Due tile", async () => {
    const root = await drawPage(run("kestrel-ruled"), null);
    expect(headline(root)).toBe("Ruled: Delivery not met");
    expect(rowWords(root)).toEqual(["Payment recorded", "Ruled"]);
    expect(tiles(root).join("|")).not.toMatch(/Due/u);
  });

  it("paid, then the seller's 150-of-200 shipment: the seller's statement is the headline, the row waits for the holder, no Due tile", async () => {
    const root = await drawPage(run("kestrel-paid-short"), null);
    expect(headline(root)).toMatch(
      /^The seller said delivery was not met\. You can raise a problem until /u,
    );
    expect(rowWords(root)).toEqual(["Payment recorded", "Waiting for you"]);
    expect(tiles(root).join("|")).not.toMatch(/Due/u);
    // The headline and the first screen carry no tally or prefix; "Where it stands" in Technical details keeps its form (#654)
    // but never says "not due" for the paid term.
    expect(text(root.querySelector('[data-surface="top"]'))).not.toMatch(
      /\(\d+ of \d+\)|Terms:/u,
    );
    expect(text(root)).not.toMatch(/not due/iu);
  });

  it("paid, the seller has said, the holder has not: the holder is the one to speak, not the seller", async () => {
    const root = await drawPage(run("alder-clean"), null);
    expect(headline(root)).toBe(
      "Payment recorded. The seller has said how it went; waiting for you to say.",
    );
    expect(headline(root)).not.toMatch(/waiting for the seller/iu);
    expect(rowWords(root)).toEqual(["Payment recorded", "Waiting for you"]);
    expect(tiles(root).join("|")).not.toMatch(/Due/u);
    expect(text(root.querySelector("[data-top-line]"))).not.toMatch(
      /\(\d+ of \d+\)|Terms:/u,
    );
  });
});

describe("settlement and agreement are read per term, not by count", () => {
  const owes = (amount: number) => ({ amount_minor: amount, currency: "BTC" });
  const payeeLegOfTheSamePayment = (m: Obj) => {
    const settle = m.sealed_steps.find((s: Obj) => s.leg !== null);
    m.sealed_steps.push({
      ...settle,
      record: "dd".repeat(32),
      leg: {
        ...settle.leg,
        value: { ...settle.leg.value, leg: "payee_observed" },
      },
    });
  };

  it("two terms owing the same amount and one payment: the copy does not say which it is for, so neither reads as paid, in any row order", async () => {
    const equal = (m: Obj) => {
      m.rows = m.rows.map((r: Obj) =>
        r.id === "delivered"
          ? { ...r, owed_by: "buyer", owed: owes(2000), status: "not_due" }
          : r,
      );
      payeeLegOfTheSamePayment(m);
    };
    const words = async (reverse: boolean) =>
      rowWords(
        await edited("alder-clean", (m) => {
          equal(m);
          if (reverse) m.rows.reverse();
        }),
      );
    // The payer's and the payee's legs of one payment are one payment; two owing terms of one amount leave it ambiguous.
    expect(await words(false)).toEqual(["Waiting for you", "Not due"]);
    expect(await words(true)).toEqual(["Not due", "Waiting for you"]);
  });

  it("a payment settles a term only in the unit and scale the term counts in", async () => {
    const withScale = async (value: string, scale: number) =>
      rowWords(
        await edited("alder-clean", (m) => {
          for (const s of m.sealed_steps)
            if (s.leg !== null)
              s.money.amount = {
                ...s.money.amount,
                value: { assetCode: "BTC", assetScale: scale, value },
              };
        }),
      );
    // 2,000 msat is scale 11 and value 2000; the same quantity at scale 8 or another quantity at scale 12 is not recognised.
    expect((await withScale("2000", 11))[0]).toBe("Payment recorded");
    expect((await withScale("2", 8))[0]).toBe("Waiting for you");
    expect((await withScale("2000", 12))[0]).toBe("Waiting for you");
  });

  it("a payment is never assumed for a term whose amount it is not", async () => {
    const root = await edited("alder-clean", (m) => {
      m.rows = m.rows.map((r: Obj) =>
        r.id === "delivered"
          ? { ...r, owed_by: "buyer", owed: owes(3000), status: "not_due" }
          : r,
      );
      // A second, distinct payment of the first term's amount: still nothing for the 3000 term.
      const settle = m.sealed_steps.find((s: Obj) => s.leg !== null);
      m.sealed_steps.push({
        ...settle,
        record: "ff".repeat(32),
        leg: {
          ...settle.leg,
          value: {
            ...settle.leg.value,
            payment_ref: { type: "ln.payment_hash", value: "00".repeat(32) },
          },
        },
      });
    });
    // Two distinct payments of the first term's amount: which one is for it is not said, and none fits the 3000 term.
    expect(rowWords(root)).toEqual(["Waiting for you", "Not due"]);
  });

  it("the payment is the only term and nobody has said: the headline says the payment, not 'nothing is due'", async () => {
    const root = await edited("alder-clean", (m) => {
      m.rows = m.rows
        .filter((r: Obj) => r.id === "paid_as_agreed")
        .map((r: Obj) => ({ ...r, status: "not_due" }));
      for (const s of m.sealed_steps)
        if (s.statements !== null)
          s.statements = { ...s.statements, value: [] };
    });
    expect(headline(root)).toBe("Payment recorded");
  });

  it("'Going as agreed so far' names only the terms both sides said: a payment only the buyer said is not one", async () => {
    const root = await edited("alder-clean", (m) => {
      m.rows = m.rows.map((r: Obj) =>
        r.id === "delivered"
          ? { ...r, status: "agreed_so_far", value: "met" }
          : r,
      );
    });
    expect(headline(root)).toBe("Going as agreed so far");
    const sub = text(root.querySelector("[data-going]"));
    expect(sub).toMatch(/^Both sides said delivery was met\./u);
    expect(sub).not.toMatch(/payment/iu);
    // The window's date is read from the row it belongs to (its own source), not from the list of rows.
    expect(
      root.querySelector('[data-going] [data-ptr$="/window_end"]'),
    ).not.toBeNull();
  });

  it("both sides' statements in the copy while the report says waiting: the row says both have said", async () => {
    const root = await edited("alder-clean", (m) => {
      const theirs = m.sealed_steps.find(
        (s: Obj) => s.statements !== null && s.book.value === "other",
      );
      m.sealed_steps.push({
        ...theirs,
        record: "ee".repeat(32),
        book: { ...theirs.book, value: "holder" },
      });
    });
    expect(rowWords(root)).toEqual([
      "Payment recorded",
      "Both sides have said",
    ]);
    expect(headline(root)).toBe("Still open: each step is below");
  });
});

describe("the headline follows who has spoken", () => {
  // The seller's record (the other book) and the holder's, by the book each step is in.
  const flip = (book: string) => (m: Obj) => {
    for (const s of m.sealed_steps)
      if (s.statements !== null && s.book.value === "other")
        s.book = { ...s.book, value: book };
  };

  it("the holder has said and the seller has not: waiting for the seller to say", async () => {
    const root = await edited("alder-clean", flip("holder"));
    expect(headline(root)).toBe(
      "Payment recorded. You've said how it went; waiting for the seller to say.",
    );
    expect(rowWords(root)).toEqual([
      "Payment recorded",
      "Waiting for the other side",
    ]);
  });

  it("nobody has said and the payment is recorded: no one has said yet", async () => {
    const root = await edited("alder-clean", (m) => {
      for (const s of m.sealed_steps)
        if (s.statements !== null && s.book.value === "other")
          s.statements = { ...s.statements, value: [] };
    });
    expect(headline(root)).toBe(
      "Payment recorded. Neither side has said yet whether the other terms were met.",
    );
    expect(rowWords(root)).toEqual([
      "Payment recorded",
      "Waiting for the other side",
    ]);
  });

  it("a payment leg that is not settled leaves its term due: the Due tile and 'Not due' stay", async () => {
    const root = await edited("kestrel-paid-short", (m) => {
      for (const s of m.sealed_steps)
        if (s.leg !== null)
          s.leg = { ...s.leg, value: { ...s.leg.value, status: "pending" } };
    });
    expect(rowWords(root)).toContain("Not due");
    expect(tiles(root).join("|")).not.toMatch(/Payment recorded/u);
  });

  it("every term agreed so far and met: 'Going as agreed so far', who said what under it, no tally", async () => {
    const root = await edited("alder-clean", (m) => {
      m.rows = m.rows.map((r: Obj) => ({
        ...r,
        status: "agreed_so_far",
        value: "met",
      }));
      for (const s of m.sealed_steps) if (s.leg !== null) s.leg = null;
    });
    expect(headline(root)).toBe("Going as agreed so far");
    expect(text(root.querySelector("[data-going]"))).toMatch(
      /^Both sides said .+ were met\. Either side can raise a problem until /u,
    );
  });
});

/** The fixtures hold what the run's pages held (so the tests above read the run, not a stand-in). */
describe("the fixtures are the run's records", () => {
  it("each has its bundle and capsulectl's report, and the Alder deal's rows still read 'waiting' in the report", () => {
    const rows = (run("alder-clean").bundle()["extensions"] as Obj)[
      "x-deal-report/v0"
    ]["agent_input"]["rows"] as Obj[];
    expect(rows.map((r) => r["status"])).toEqual(["waiting", "waiting"]);
    expect(
      readFileSync(
        resolve(
          process.cwd(),
          "..",
          "tests",
          "testdata",
          "ard-run",
          "alder-clean.verify.json",
        ),
        "utf8",
      ),
    ).toContain("VALID");
  });
});

describe("under a ruling the seller's own record is said, with its count (Sherlock2, #682)", () => {
  it("the ruled Kestrel deal: the count read from the seller's delivery record, and that the ruling moves no money", async () => {
    const root = await drawPage(run("kestrel-ruled"), null);
    const line = text(root.querySelector("[data-ruled-line]"));
    expect(line).toMatch(
      /^.+'s own record says it delivered 150 of 200\. The ruling records that\. It doesn't move money\.$/u,
    );
  });

  it("a record that states no count says the term was not met; a ruling that orders a remedy draws no line", async () => {
    const noCount = await edited("kestrel-ruled", (m) => {
      for (const s of m.sealed_steps)
        if (s.observed !== null)
          s.observed = { ...s.observed, value: "partial" };
    });
    expect(text(noCount.querySelector("[data-ruled-line]"))).toMatch(
      /own record says delivery was not met\. The ruling records that\./u,
    );
    const remedy = await edited("kestrel-ruled", (m) => {
      m.rows = m.rows.map((r: Obj) =>
        r.status === "ruled" ? { ...r, remedy: "due" } : r,
      );
    });
    expect(remedy.querySelector("[data-ruled-line]")).toBeNull();
  });

  it("a count only from a partial delivery of the delivery term, from the one statement the ruling can rest on", async () => {
    // Not a partial delivery ("missing:..."): the generic line, never "delivered 50 of 200".
    const missing = await edited("kestrel-ruled", (m) => {
      for (const s of m.sealed_steps)
        if (s.observed !== null)
          s.observed = { ...s.observed, value: "missing:badges_50_of_200" };
    });
    expect(text(missing.querySelector("[data-ruled-line]"))).toMatch(
      /own record says delivery was not met\./u,
    );
    // Two statements of the seller's that the term was not met: which one the ruling rests on is not said, so nothing is.
    const two = await edited("kestrel-ruled", (m) => {
      const theirs = m.sealed_steps.find(
        (s: Obj) =>
          s.statements !== null &&
          s.book.value === "other" &&
          s.observed !== null,
      );
      m.sealed_steps.push({ ...theirs, record: "ab".repeat(32) });
    });
    expect(two.querySelector("[data-ruled-line]")).toBeNull();
  });
});
