// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// "How you can trust this report" (capsule-viewer#556, step C): the trust
// section every contract-report grouping draws, and the judge-calibration
// section that sits above it. The states come from one checks list, a check
// is shown passed only when this page's verifier ran it, the closing line
// follows the copy (private: the reader's zone, named; shared: UTC; a page
// that ran no script claims no check), and the core strip stays first.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import type { BundleVerificationResult } from "@action-state-group/agent-action-capsule";
import { renderEvidenceGraph } from "../src/browser.js";
import { DEFAULT_WORDS } from "../src/contract-report-wording.js";
import {
  CHECK_STATES,
  closingLine,
  copyTime,
  recordsState,
  trustChecks,
} from "../src/report-trust.js";
import type { ProvenanceLine } from "../src/report-provenance.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

type Obj = Record<string, unknown>;

const W = DEFAULT_WORDS.lines;
const STATE_WORDS: Record<string, string> = {
  passed: "✓ passed",
  reported: "◐ reported, not checked here",
  "not-checked": "○ not checked here",
  failed: "✗ failed",
};

const claimResult = (status: "pass" | "withheld" | "fail") => ({
  status,
  findings: [],
});

/** Only the members `recordsState` reads: the strict verifier's verdict and claims. */
function verifiedWith(
  strict: "none" | "valid" | "invalid",
  claims: readonly ("pass" | "fail" | "withheld")[] = ["pass", "pass", "pass"],
): BundleVerificationResult {
  return {
    ...(strict === "none"
      ? {}
      : {
          strict: {
            verdict: strict === "valid" ? "VALID" : "INVALID",
            claims: claims.map((status, i) => ({
              name: `claim-${i}`,
              status,
              findings: [],
            })),
          },
        }),
  } as unknown as BundleVerificationResult;
}

const line = (
  key: ProvenanceLine["key"],
  extra: Partial<ProvenanceLine> = {},
): ProvenanceLine => ({
  key,
  label: key,
  text: `${key} text`,
  brief: key,
  state: "stated",
  ...extra,
});

describe("the records check", () => {
  it("is passed only when the strict verifier ran and every one of its claims passed", () => {
    expect(recordsState(verifiedWith("valid"))).toBe("passed");
  });
  it("is not checked when this runtime ran no strict check, never passed", () => {
    expect(recordsState(verifiedWith("none"))).toBe("not-checked");
    expect(recordsState(verifiedWith("valid", []))).toBe("not-checked");
  });
  it("is failed when any claim failed, whichever it is (an invalid record signature, a checkpoint that does not authenticate)", () => {
    expect(recordsState(verifiedWith("valid", ["pass", "fail", "pass"]))).toBe(
      "failed",
    );
  });
  it("does not read the overall verdict: INVALID with every record claim passing is a failed witness, which the witness row says", () => {
    expect(recordsState(verifiedWith("invalid", ["pass"]))).toBe("passed");
  });
  it("is not checked when a claim is withheld, such as unsigned records, and never passed", () => {
    expect(
      recordsState(verifiedWith("valid", ["pass", "withheld", "pass"])),
    ).toBe("not-checked");
  });
});

describe("the checks list", () => {
  const states = (witness: ProvenanceLine["witness"]) =>
    trustChecks(
      [
        line("judge"),
        line("witness", witness === undefined ? {} : { witness }),
        line("verifier"),
      ],
      verifiedWith("valid"),
      W,
    ).find((c) => c.key === "witness")!.state;

  it("maps the witness status to the four states", () => {
    expect(states("verified")).toBe("passed");
    expect(states("invalid")).toBe("failed");
    expect(states("not-checked")).toBe("reported");
    expect(states("absent")).toBe("not-checked");
    expect(states(undefined)).toBe("not-checked");
  });

  it("shows a judge the bundle states as reported, never passed", () => {
    const judge = (state: ProvenanceLine["state"]) =>
      trustChecks(
        [line("judge", { state }), line("verifier")],
        verifiedWith("valid"),
        W,
      ).find((c) => c.key === "judge")!.state;
    expect(judge("stated")).toBe("reported");
    expect(judge("mixed")).toBe("reported");
    expect(judge("withheld")).toBe("not-checked");
    expect(judge("not-stated")).toBe("not-checked");
  });

  it("names the code that ran the records check in that row", () => {
    const records = trustChecks(
      [line("verifier", { text: "this page's code ran it" })],
      verifiedWith("valid"),
      W,
    ).find((c) => c.key === "records")!;
    expect(records.state).toBe("passed");
    expect(records.ran!.text).toBe("this page's code ran it");
  });
});

describe("the records row's sentence", () => {
  const textFor = (v: BundleVerificationResult): string =>
    trustChecks([line("verifier")], v, W).find((c) => c.key === "records")!
      .text;
  it("says no strict check ran only when none did", () => {
    expect(textFor(verifiedWith("none"))).toContain("ran no strict check");
  });
  it("says a check could not be completed when the strict verifier ran and withheld a claim", () => {
    const text = textFor(verifiedWith("valid", ["pass", "withheld"]));
    expect(text).toContain("could not be completed");
    expect(text).not.toContain("ran no strict check");
  });
});

describe("the closing line", () => {
  const at = new Date("2026-11-28T18:30:00Z");

  it("claims no check when the page ran no script", () => {
    const text = closingLine(W, {});
    expect(text).not.toContain("Checked by this page");
    expect(text.startsWith("This report's sealed results")).toBe(true);
  });

  it("a shared copy prints UTC and leaves out names, payees and contact", () => {
    const text = closingLine(W, { checkedAt: at, copy: "shared" });
    expect(text).toContain("UTC");
    expect(text).toContain("18:30");
    expect(text).toContain("leaves out names, payees and contact");
  });

  it("a private copy names the reader's zone", () => {
    const text = copyTime(at, "private");
    // Intl names the zone ("UTC", "CST", "GMT+1", ...): a time is never bare.
    expect(text).toMatch(/[A-Za-z]{3,}|GMT[+-]\d/u);
    expect(closingLine(W, { checkedAt: at })).toContain("Checked by this page");
  });
});

// ---- the section on real pages, drawn by the full host --------------------

function fixture(name: string): Obj {
  return JSON.parse(
    readFileSync(resolve(process.cwd(), "test", "testdata", name), "utf8"),
  ) as Obj;
}

async function page(
  file: string,
  trust?: { checkedAt?: Date; copy?: "private" | "shared" },
): Promise<HTMLElement> {
  const { bundle } = await sealEvidenceBundle(fixture(file));
  const root = document.createElement("main");
  await renderEvidenceGraph(
    bundle,
    root,
    undefined,
    trust === undefined ? {} : { trust },
  );
  return root;
}

describe.each([
  ["outcome", "outcome-report-bundle.json"],
  ["eu", "compliance-bundle.json"],
])("the %s report", (_name, file) => {
  it("draws the heading, pills and rows from one list, and the core strip stays first", async () => {
    const root = await page(file);
    const strip = root.querySelector<HTMLElement>("[data-core-strip]")!;
    expect(root.querySelector('[data-region="L0"]')!.firstChild).toBe(strip);
    const section = root.querySelector('[data-section="trust"]')!;
    expect(section.querySelector("h2")!.textContent).toBe(
      "How you can trust this report",
    );
    // V6: every pill's count equals the rows in that state.
    for (const state of CHECK_STATES) {
      const rows = section.querySelectorAll(
        `.trust-state[data-state="${state}"]`,
      ).length;
      const pill = section.querySelector(`.trust-pill[data-state="${state}"]`);
      if (rows === 0) expect(pill).toBeNull();
      else {
        const [mark, ...word] = STATE_WORDS[state]!.split(" ");
        expect(pill!.textContent).toBe(`${mark} ${rows} ${word.join(" ")}`);
      }
    }
    // The four state words are the issue's, nothing else marks a state.
    for (const word of section.querySelectorAll(".trust-state"))
      expect(Object.values(STATE_WORDS)).toContain(word.textContent);
  });

  it("shows nothing passed that this page did not run (V12): no strict result, no passed row", async () => {
    const root = await page(file);
    const records = root.querySelector(
      '[data-trust-row="producer-signatures"] .trust-state',
    )!;
    expect(records.getAttribute("data-state")).not.toBe("passed");
  });

  it("says no check ran on a page without a script and names the check on one with it", async () => {
    const bare = await page(file);
    expect(bare.querySelector(".trust-close")!.getAttribute("data-close")).toBe(
      "unchecked",
    );
    const ran = await page(file, {
      checkedAt: new Date("2026-11-28T18:30:00Z"),
      copy: "shared",
    });
    const close = ran.querySelector(".trust-close")!;
    expect(close.getAttribute("data-close")).toBe("checked");
    expect(close.textContent).toContain("18:30 UTC");
  });

  it("puts the judge-calibration section above the trust section, with no human re-grade records said plainly", async () => {
    const root = await page(file);
    const l1 = root.querySelector<HTMLElement>('[data-region="L1"]')!;
    const cal = l1.querySelector('[data-section="human-checks"]')!;
    const trust = l1.querySelector('[data-section="trust"]')!;
    expect(cal).not.toBeNull();
    expect(
      cal.compareDocumentPosition(trust) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(cal.textContent).toContain("No human re-grade records");
  });

  it("holds keys and hashes only in the trust section's own rows (the check-it-yourself row)", async () => {
    const root = await page(file);
    const anchors = root.querySelectorAll(
      '[data-section="trust"] [data-anchor]',
    );
    expect(anchors.length).toBeGreaterThan(0);
    // The old L2 "check yourself" card is gone: the trust row is its only place.
    expect(
      root.querySelectorAll('[data-section="check-yourself"]').length,
    ).toBe(1);
  });
});
