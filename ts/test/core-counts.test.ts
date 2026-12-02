// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// The first screen's check counts (core-strip.ts `renderCoreCounts`,
// capsule-viewer#605, Steven's ruling u1629): on a page with a verified
// Result strip the core draws, right under the strip, how many of the page's
// checks passed, failed and were not checked, and a link to every
// requirement row the module marked as having Not met results; the banner
// follows L0 (presentation contract section 9.1). A refused or failed
// bundle draws no strip and keeps the banner first.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { renderEvidenceGraph } from "../src/browser.js";
import {
  checkCounts,
  renderUnableToVerify,
} from "../src/evidence-graph-view.js";
import {
  claimAddress,
  claimHref,
  fillPendingBodies,
} from "../src/report-levels.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

type Obj = Record<string, unknown>;

const fixture = (name: string): Obj =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), "test", "testdata", name), "utf8"),
  ) as Obj;

async function render(bundle: unknown): Promise<HTMLElement> {
  // One page in the document: a case card holds the address of its case on
  // the page, so an earlier test's page would keep it.
  document.body.replaceChildren();
  const root = document.body.appendChild(document.createElement("main"));
  await renderEvidenceGraph(bundle, root, undefined, {});
  return root;
}

// The Result document wherever the bundle carries it.
function resultDocOf(source: Obj): Obj {
  const seen: unknown[] = [source];
  while (seen.length > 0) {
    const at = seen.pop();
    if (typeof at !== "object" || at === null) continue;
    if ("aggregate" in at && "claims" in at) return at as Obj;
    seen.push(...Object.values(at));
  }
  throw new Error("no Result document");
}

const counts = (root: HTMLElement): HTMLElement | null =>
  root.querySelector<HTMLElement>("[data-core-counts]");

describe("claimAddress", () => {
  it("gives two claim ids two addresses, and a link's fragment decodes to the address", () => {
    const ids = ["a/b", "a_b", "a b", "a%20b", "a%", "a", "A", "x::y.z"];
    const addresses = ids.map(claimAddress);
    expect(new Set(addresses).size).toBe(ids.length);
    for (const id of ids) {
      expect(addresses[ids.indexOf(id)]).not.toMatch(/\s/u);
      expect(decodeURIComponent(claimHref(id).slice(1))).toBe(claimAddress(id));
    }
  });
});

describe("checkCounts", () => {
  const model = (
    statuses: readonly string[],
    failed: readonly string[] = [],
    notChecked: readonly string[] = [],
  ) => ({
    checks: statuses.map((status) => ({ status })),
    checkLists: { failed, notChecked },
  });

  it("counts passed, failed and not checked from the one check count the summary line reads", () => {
    expect(
      checkCounts(model(["pass", "pass", "fail", "unanchored", "skip"])),
    ).toEqual({ passed: 2, failed: 1, notChecked: 2 });
  });

  it("counts a failure outside the numbered checks once, and not the ground a numbered check already counts", () => {
    expect(
      checkCounts(model(["pass", "fail"], ["record-digests", "extra-failure"])),
    ).toEqual({ passed: 1, failed: 2, notChecked: 0 });
  });

  it("counts each check the page lists as not checked here", () => {
    expect(
      checkCounts(model(["pass"], [], ["checkpoint-signature", "other"])),
    ).toEqual({ passed: 1, failed: 0, notChecked: 2 });
  });
});

describe("the first screen's check counts", () => {
  for (const file of ["outcome-report-bundle.json", "compliance-bundle.json"])
    it(`${file}: the strip, then the counts, then the banner, with a link to each Not met row`, async () => {
      const { bundle } = await sealEvidenceBundle(fixture(file));
      const root = await render(bundle);
      const strip = root.querySelector<HTMLElement>("[data-core-strip]")!;
      const node = counts(root)!;
      expect(node).not.toBeNull();
      // Header chrome, L0 (strip, counts, the module), then the banner.
      const L0 = root.querySelector<HTMLElement>('[data-region="L0"]')!;
      expect(strip.nextElementSibling).toBe(node);
      expect(L0.nextElementSibling!.classList.contains("cv-shell-bar")).toBe(
        true,
      );
      expect(root.querySelectorAll("[data-core-counts]")).toHaveLength(1);
      // The three counts are the page's own, as data and as words.
      const { passed, failed, notChecked } = node.dataset;
      expect(node.querySelector(".counts-line")!.textContent).toBe(
        `Checks: ${passed} passed · ${failed} failed · ${notChecked} not checked`,
      );
      const summary = root.querySelector("[data-verify-summary]")!.textContent!;
      expect(summary).toContain(`${passed} of `);
      // One link for each row the module marked, to that row.
      const rows = [
        ...root.querySelectorAll<HTMLElement>("[data-not-met-row]"),
      ];
      expect(rows.length).toBeGreaterThan(0);
      const links = [
        ...node.querySelectorAll<HTMLAnchorElement>(
          "[data-failed-rows] > li > a",
        ),
      ];
      expect(links.map((a) => a.textContent)).toEqual(
        rows.map((r) => r.dataset.rowName),
      );
      links.forEach((link, i) => {
        expect(link.getAttribute("href")).toBe(`#${rows[i]!.id}`);
        expect(root.querySelector(link.getAttribute("href")!)).toBe(rows[i]);
      });
      // And one link for each claim of the Result whose verdict is not_met
      // (verification-display 6.2, #769), under its row.
      const claimLinks = [
        ...node.querySelectorAll<HTMLAnchorElement>("a[data-claim]"),
      ];
      const notMet = (resultDocOf(fixture(file)).claims as Obj[])
        .filter((claim) => claim.verdict === "not_met")
        .map((claim) => claim.id as string);
      expect(claimLinks.map((a) => a.dataset.claim).sort()).toEqual(
        notMet.sort(),
      );
      rows.forEach((row, i) => {
        const own = (
          JSON.parse(row.dataset.notMetClaims ?? "[]") as { id: string }[]
        ).map((mark) => mark.id);
        const fold = links[i]!.parentElement!.querySelector(
          "details.counts-claims",
        )!;
        expect(
          [...fold.querySelectorAll<HTMLAnchorElement>("a[data-claim]")].map(
            (a) => a.dataset.claim,
          ),
        ).toEqual(own);
        expect(fold.querySelector("summary")!.textContent).toBe(
          `${own.length} Not met`,
        );
      });
    });

  it("a not_met claim's link opens its row and lands on the claim where the page draws it", async () => {
    const source = fixture("result-root-bundle.json");
    source.extensions = {
      ...((source.extensions as Obj | undefined) ?? {}),
      "contract-report/v1": {},
    };
    const { bundle } = await sealEvidenceBundle(source);
    const root = await render(bundle);
    const link = root.querySelector<HTMLAnchorElement>(
      "[data-core-counts] a[data-claim]",
    )!;
    expect(link).not.toBeNull();
    expect(root.querySelector("[data-claim-ref]")).toBeNull();
    link.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
    // The row's body is built a task after its toggle opens.
    await new Promise((done) => setTimeout(done, 20));
    const drawn = root.querySelector<HTMLElement>(
      `[data-claim-ref="${link.dataset.claim}"]`,
    )!;
    expect(drawn).not.toBeNull();
    for (
      let at: Element | null = drawn.parentElement;
      at !== null && at !== root;
      at = at.parentElement
    )
      if (at.tagName === "DETAILS")
        expect((at as HTMLDetailsElement).open).toBe(true);
  });

  for (const file of ["compliance-bundle.json", "outcome-report-bundle.json"])
    it(`${file}: a not_met claim's link builds and opens the card the claim is in, and lands on the claim`, async () => {
      const { bundle } = await sealEvidenceBundle(fixture(file));
      const root = await render(bundle);
      const link = root.querySelector<HTMLAnchorElement>(
        "[data-core-counts] a[data-claim]",
      )!;
      link.dispatchEvent(new window.MouseEvent("click", { bubbles: true }));
      await new Promise((done) => setTimeout(done, 50));
      const drawn = root.querySelector<HTMLElement>(
        `[data-claim-ref="${link.dataset.claim}"]`,
      )!;
      expect(drawn).not.toBeNull();
      expect(drawn.closest("[data-case]")?.id ?? drawn.id).toBe(
        decodeURIComponent(link.getAttribute("href")!.slice(1)),
      );
      for (
        let at: Element | null = drawn.parentElement;
        at !== null && at !== root;
        at = at.parentElement
      )
        if (at.tagName === "DETAILS")
          expect((at as HTMLDetailsElement).open).toBe(true);
    });

  for (const file of ["compliance-bundle.json", "outcome-report-bundle.json"])
    it(`${file}: every body built, the claim links' targets each exist once`, async () => {
      const { bundle } = await sealEvidenceBundle(fixture(file));
      const root = await render(bundle);
      fillPendingBodies(root);
      const ids = [...root.querySelectorAll("[id]")].map((node) => node.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const link of root.querySelectorAll<HTMLAnchorElement>(
        "[data-core-counts] a[data-claim]",
      ))
        expect(
          root.querySelectorAll(
            `[id="${decodeURIComponent(link.getAttribute("href")!.slice(1))}"]`,
          ),
          link.dataset.claim,
        ).toHaveLength(1);
    });

  it("a plain Result page, where no module marks a row, still links each not_met claim, to where the page draws it", async () => {
    const source = fixture("result-root-bundle.json");
    const { bundle } = await sealEvidenceBundle(source);
    const root = await render(bundle);
    expect(root.querySelector("[data-not-met-row]")).toBeNull();
    const notMet = (resultDocOf(source).claims as Obj[])
      .filter((claim) => claim.verdict === "not_met")
      .map((claim) => claim.id as string);
    expect(notMet.length).toBeGreaterThan(0);
    const links = [
      ...root.querySelectorAll<HTMLAnchorElement>(
        "[data-core-counts] a[data-claim]",
      ),
    ];
    expect(links.map((a) => a.dataset.claim).sort()).toEqual(notMet.sort());
    // A real address, so the static page needs no script: the claim's own
    // element carries it.
    for (const link of links) {
      const target = root.querySelector(
        `[id="${decodeURIComponent(link.getAttribute("href")!.slice(1))}"]`,
      )!;
      expect(target).not.toBeNull();
      expect((target as HTMLElement).dataset.claimRef).toBe(link.dataset.claim);
    }
  });

  it("a calibration claim is no claim the counts link to: the strip's figure leaves it out, and so do the links", async () => {
    const source = fixture("result-root-bundle.json");
    source.extensions = {
      ...((source.extensions as Obj | undefined) ?? {}),
      "contract-report/v1": {},
    };
    const claims = resultDocOf(source).claims as Obj[];
    const calibrated = claims.find((claim) => claim.verdict === "not_met")!;
    calibrated.type = "calibration";
    const { bundle } = await sealEvidenceBundle(source);
    const root = await render(bundle);
    const linked = [
      ...root.querySelectorAll<HTMLAnchorElement>(
        "[data-core-counts] a[data-claim]",
      ),
    ].map((a) => a.dataset.claim);
    expect(linked).not.toContain(calibrated.id);
    // A row whose only not_met claim is the calibration check has no entry.
    expect(
      [...root.querySelectorAll("[data-core-counts] [data-failed-rows] > li")]
        .length,
    ).toBe(new Set(linked).size);
  });

  it("a link opens every toggle around its row", async () => {
    const { bundle } = await sealEvidenceBundle(
      fixture("compliance-bundle.json"),
    );
    const root = await render(bundle);
    const link = counts(root)!.querySelector<HTMLAnchorElement>(
      "[data-failed-rows] a",
    )!;
    const row = root.querySelector<HTMLElement>(link.getAttribute("href")!)!;
    const closed = [...root.querySelectorAll("details")].filter(
      (d) => d.contains(row) && !d.open,
    );
    link.dispatchEvent(new MouseEvent("click", { bubbles: true }));
    for (const d of closed) expect(d.open).toBe(true);
    if (row.tagName === "DETAILS")
      expect((row as HTMLDetailsElement).open).toBe(true);
  });

  it("a bundle that did not verify keeps the banner first and draws no counts", async () => {
    const { bundle } = await sealEvidenceBundle(
      fixture("outcome-report-bundle.json"),
    );
    // A record changed after sealing: its digest no longer matches.
    const records = (bundle as Obj).records as Obj[];
    records[0] = { ...records[0]!, content: { tampered: true } };
    const root = await render(bundle);
    expect(root.querySelector("[data-core-strip]")).toBeNull();
    expect(counts(root)).toBeNull();
    expect(
      root.querySelector<HTMLElement>("[data-verify]")!.dataset.verify,
    ).toBe("failed");
    expect(
      (root.firstElementChild as HTMLElement).classList.contains(
        "cv-shell-bar",
      ),
    ).toBe(true);
  });

  it("two reports mounted in one document keep their own row ids, and a link opens its own report's row", async () => {
    const { bundle } = await sealEvidenceBundle(
      fixture("outcome-report-bundle.json"),
    );
    const first = await render(bundle);
    const second = await render(bundle);
    const ids = [...document.querySelectorAll("[data-not-met-row]")].map(
      (row) => row.id,
    );
    expect(new Set(ids).size).toBe(ids.length);
    const link = counts(second)!.querySelector<HTMLAnchorElement>(
      "[data-failed-rows] a",
    )!;
    const row = second.querySelector<HTMLElement>(link.getAttribute("href")!)!;
    expect(first.contains(row)).toBe(false);
    expect(document.getElementById(row.id)).toBe(row);
  });

  it("while the checks run, the page is the checking banner alone: no strip and no counts above it (presentation contract 9.1)", async () => {
    const { bundle } = await sealEvidenceBundle(
      fixture("outcome-report-bundle.json"),
    );
    const root = document.body.appendChild(document.createElement("main"));
    const done = renderEvidenceGraph(bundle, root, undefined, {});
    // Before the verification result is in hand.
    await Promise.resolve();
    expect(
      root.querySelector<HTMLElement>("[data-verify]")!.dataset.verify,
    ).toBe("checking");
    expect(root.querySelector("[data-core-strip]")).toBeNull();
    expect(counts(root)).toBeNull();
    expect(
      (root.firstElementChild as HTMLElement).classList.contains(
        "cv-shell-bar",
      ),
    ).toBe(true);
    await done;
    // Once the checks finish the Result leads.
    expect(counts(root)).not.toBeNull();
  });

  it("a viewer unable to verify draws its banner first, with no strip and no counts", () => {
    const root = document.body.appendChild(document.createElement("main"));
    renderUnableToVerify(root);
    expect((root.firstElementChild as HTMLElement).dataset.verify).toBe(
      "unable",
    );
    expect(root.querySelector("[data-core-strip]")).toBeNull();
    expect(counts(root)).toBeNull();
  });
});
