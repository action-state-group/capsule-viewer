// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
// #705: the Payment tile's second unit travels with its separator, one piece that a narrow tile moves whole, so the
// separator dot is never the last thing on a line. The 393 px golden (both-sides-checked-393.png) shows it drawn.
import { describe, expect, it } from "vitest";
import {
  FIXTURES,
  drawPage,
  moduleRegions,
} from "./helpers/receipt-deal-v1-pages.js";

describe("the amount tile's two units (#705)", () => {
  it("puts the separator inside the second unit's piece, never between the units", async () => {
    let pairs = 0;
    for (const fixture of FIXTURES) {
      const root = await drawPage(fixture, null);
      for (const region of moduleRegions(root)) {
        for (const pair of region.querySelectorAll(".cv-rcpt-pair")) {
          pairs += 1;
          expect(pair.textContent, fixture.name).toMatch(/^ · \S/u);
          // the first unit ends the value before it: no separator text outside the piece
          const value = pair.parentElement!;
          const before = [...value.childNodes]
            .slice(0, [...value.childNodes].indexOf(pair))
            .map((n) => n.textContent)
            .join("");
          expect(before, fixture.name).not.toMatch(/·/u);
        }
      }
    }
    expect(pairs).toBeGreaterThan(0);
  });
});
