// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// capsule-viewer#1322: a producer's wording pack describes a record's
// disclosed output. The record page shows the members the pack names as
// labelled lines, each label marked as the producer's, never as checked; a
// member it does not name is drawn raw and marked; the page never guesses.
// The record is the fictitious claim C-1042 of capsule-examples otel/DEMO.md.

import { createHash } from "node:crypto";
import { expect, it } from "vitest";
import { buildVerifiedBundleContext } from "@action-state-group/agent-action-capsule";
import { contractReportWords } from "../src/contract-report-wording.js";
import { renderRecordPage } from "../src/record-page.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

type Obj = Record<string, unknown>;

const DECISION = {
  claim_id: "C-1042",
  decision: "approved",
  payout: "1250.00",
  reason: "within policy limit",
  reviewers: ["rule engine", "second check"],
  policy_id: "P-77",
};

async function page(
  entries: Record<string, string> | undefined,
  output: unknown = DECISION,
): Promise<HTMLElement> {
  const { bundle } = await sealEvidenceBundle({
    root: "dec",
    records: [{ capsule_id: "dec", action_type: "decide" }],
    disclosures: {
      dec: { agent_input: { claim_id: "C-1042" }, agent_output: output },
    },
  } as Obj);
  const context = await buildVerifiedBundleContext(bundle);
  const wording =
    entries === undefined
      ? undefined
      : (() => {
          const pack = JSON.stringify({
            wording_pack_version: "aac.wording-pack/v0",
            id: "test/decision@1",
            locale: "en",
            entries: { "layout.grouping": "generic", ...entries },
          });
          return {
            pack,
            sha256: createHash("sha256").update(pack).digest("hex"),
          };
        })();
  const words = await contractReportWords("generic", wording);
  const capsuleId = [...context.recordIndex.keys()][0]!;
  const root = document.createElement("main");
  root.append(
    renderRecordPage(
      { context, capsuleId, stamps: [], result: undefined, voice: "shared" },
      words,
    ),
  );
  return root;
}

const PACK = {
  "payload.decision.label": "Outcome",
  "payload.reason.label": "Why",
  "payload.payout.label": "Payout (USD)",
  "payload.payout.format": "amount",
  "payload.reviewers.label": "Checked by",
  "payload.reviewers.format": "list",
};

const lines = (root: HTMLElement) =>
  [...root.querySelectorAll<HTMLElement>('[data-l3="decision"] dl > dt')].map(
    (dt) => ({
      label: dt.textContent,
      producer: dt.querySelector('i[data-source="producer"]') !== null,
      value: (dt.nextElementSibling as HTMLElement).textContent,
      raw: dt.nextElementSibling!.querySelector('[data-tag="raw"]') !== null,
    }),
  );

it("shows the members the pack names as labelled lines, marked as the producer's words", async () => {
  const root = await page(PACK);
  const shown = lines(root);
  const by = (label: string) => shown.find((l) => l.label === label)!;
  expect(by("Outcome")).toMatchObject({ producer: true, raw: false });
  expect(by("Outcome").value).toBe("approved");
  expect(by("Why").value).toBe("within policy limit");
  // An amount keeps its sealed decimal text: never parsed or rounded.
  expect(by("Payout (USD)").value).toBe("1250.00");
  expect(by("Checked by").value).toBe("rule engine, second check");
  expect(root.querySelector('[data-l3="decision"]')!.textContent).toContain(
    "did not check",
  );
});

it("draws a member the pack does not name raw, marked as not described by the producer; never a guessed label", async () => {
  const shown = lines(await page(PACK));
  for (const key of ["claim_id", "policy_id"]) {
    const line = shown.find((l) => l.label === key)!;
    expect(line.producer).toBe(false);
    expect(line.raw).toBe(true);
  }
  expect(shown.find((l) => l.label === "claim_id")!.value).toContain("C-1042");
  expect(shown.filter((l) => l.raw)).toHaveLength(2);
});

it("keeps the full payload one click away", async () => {
  const root = await page(PACK);
  const full = root.querySelector('[data-l3="decision"] details pre')!;
  expect(JSON.parse(full.textContent!)).toEqual(DECISION);
});

it("draws nothing new when no pack names a member of the payload", async () => {
  expect(
    (await page(undefined)).querySelector('[data-l3="decision"]'),
  ).toBeNull();
  expect(
    (await page({ "payload.unrelated.label": "X" })).querySelector(
      '[data-l3="decision"]',
    ),
  ).toBeNull();
});

it("leaves the integrity ladder unchanged beside the decision lines", async () => {
  const withPack = await page(PACK);
  const without = await page(undefined);
  const rungs = (r: HTMLElement) =>
    [...r.querySelectorAll<HTMLElement>("tr[data-rung]")].map(
      (tr) => `${tr.dataset.rung}:${tr.dataset.rungStatus}`,
    );
  expect(rungs(withPack)).toEqual(rungs(without));
  expect(rungs(withPack).length).toBeGreaterThan(0);
});

it("a payload that is not an object draws no decision lines", async () => {
  expect(
    (await page(PACK, "approved")).querySelector('[data-l3="decision"]'),
  ).toBeNull();
});
