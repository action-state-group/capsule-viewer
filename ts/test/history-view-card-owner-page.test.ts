// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
// The owner's deals page drawn from the signed card (capsule-viewer#843): `page: "deals"` on the holder's own card input
// draws section 13's page from the card's deals and the holder's own record; the card page itself is unchanged.
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { buildHistoryView, renderHistoryView } from "../src/history-view.js";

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

const owner = (): Json => ({ ...clone(cases["card-yours"]!), page: "deals" });

function reasons(input: unknown): readonly string[] {
  const b = buildHistoryView(input);
  return b.ok ? [] : b.reasons;
}

describe("the owner's deals page from a card (#843)", () => {
  it("draws section 13's page, not the card page", () => {
    const div = document.createElement("div");
    expect(renderHistoryView(owner(), div)).toBe(true);
    expect(div.querySelector('[data-history="rows"]')).not.toBeNull();
  });

  it("without page the card page is drawn as before", () => {
    expect(reasons(cases["card-yours"])).toEqual([]);
  });

  it("page is refused on a card someone was sent", () => {
    const theirs = { ...clone(cases["card-theirs"]!), page: "deals" };
    expect(reasons(theirs).join("\n")).toContain("input.page");
  });

  it("the owner-only deal members are refused on a card someone was sent", () => {
    const theirs = clone(cases["card-theirs"]!) as Json;
    theirs["deals"] = { "deal-301": { counterparty: "Acme" } };
    expect(reasons(theirs).join("\n")).toContain("input.deals");
  });

  it("a counterparty reaches the page and never the card's download", () => {
    const input = owner();
    const deals = input["deals"] as Record<string, Json>;
    deals["deal-301"]!["counterparty"] = "Acme Print";
    const div = document.createElement("div");
    expect(renderHistoryView(input, div)).toBe(true);
    expect(div.textContent).toContain("Acme Print");
    const machine = input["machine"] as { text: string };
    expect(machine.text).not.toContain("Acme Print");
  });

  it("an other-side statement must cite the deal's own record", () => {
    const input = owner();
    const deals = input["deals"] as Record<string, Json>;
    deals["deal-301"]!["other_side"] = {
      side: "seller",
      result: "met",
      record: "zzzz",
    };
    expect(reasons(input).join("\n")).toContain("other_side.record");
  });

  it("opened_at and last_at come together", () => {
    const input = owner();
    const deals = input["deals"] as Record<string, Json>;
    deals["deal-301"]!["opened_at"] = "2026-11-01T00:00:00Z";
    expect(reasons(input).join("\n")).toContain("opened_at and last_at");
  });

  it("the owner's own card: rows are drawn and the card's text names no counterparty", () => {
    const input = owner();
    const deals = input["deals"] as Record<string, Json>;
    deals["deal-301"]!["counterparty"] = "Acme Print";
    const div = document.createElement("div");
    expect(renderHistoryView(input, div)).toBe(true);
    expect(div.textContent).toContain("Ruled: their side's term not met");
    expect(div.textContent).toContain(
      "11 deals: 3 met, 2 not met, 3 ruled against you",
    );
    expect(div.querySelectorAll('[data-history="row"]').length).toBeGreaterThan(
      0,
    );
    expect((input["machine"] as { text: string }).text).not.toContain(
      "Acme Print",
    );
  });

  it("the page offers the card's download: byte for byte machine.text, no counterparty, and no link carries an owner-only member (Sherlock2, option A)", () => {
    const input = owner();
    const deals = input["deals"] as Record<string, Json>;
    deals["deal-301"]!["counterparty"] = "Acme Print";
    deals["deal-301"]!["other_side"] = {
      side: "seller",
      result: "met",
      record: "deal-301",
    };
    const div = document.createElement("div");
    expect(renderHistoryView(input, div)).toBe(true);
    const a = div.querySelector<HTMLAnchorElement>(
      'a[data-history="download"]',
    );
    expect(a).not.toBeNull();
    const text = (input["machine"] as { text: string }).text;
    expect(a!.textContent).toBe("Download your private card");
    expect(
      decodeURIComponent(
        a!.getAttribute("href")!.split(",").slice(1).join(","),
      ),
    ).toBe(text);
    expect(a!.getAttribute("download")).toBe(
      (input["machine"] as { file: string }).file,
    );
    expect(text).not.toContain("Acme Print");
    for (const l of div.querySelectorAll("a[href]"))
      expect(decodeURIComponent(l.getAttribute("href")!)).not.toContain(
        "Acme Print",
      );
  });
});
