// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// The source check recomputes a Day by day "No cases" day (#931): a day
// strictly between two of the report's days that neither the days nor a
// not-yet-in-force conversation holds. A tampered day fails.

import { describe, expect, it } from "vitest";
import { deriveReport } from "./helpers/contract-report-adapter.js";

const day = (text: string): Element => {
  const el = document.createElement("data");
  el.textContent = text;
  return el;
};
const days = [{ date: "2025-06-01" }, { date: "2025-06-04" }];
const gap = (text: string, later: unknown[] = []): string | null | undefined =>
  deriveReport("gapday", [days, later], [], undefined, day(text));

describe("the gapday derivation", () => {
  it("passes a day between two report days that nothing holds", () => {
    expect(gap("2025-06-02")).toBe("2025-06-02");
    expect(gap("2025-06-03")).toBe("2025-06-03");
  });
  it("fails a report day, a day outside the span, and a day a later conversation holds", () => {
    expect(gap("2025-06-01")).toBeNull();
    expect(gap("2025-06-04")).toBeNull();
    expect(gap("2025-06-05")).toBeNull();
    expect(gap("2025-05-31")).toBeNull();
    expect(gap("2025-06-02", [{ dated: { date: "2025-06-02" } }])).toBeNull();
    expect(gap("06 Jun")).toBeNull();
  });
});
