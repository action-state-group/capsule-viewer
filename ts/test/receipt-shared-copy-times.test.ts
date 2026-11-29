// SPDX-License-Identifier: Apache-2.0
// @vitest-environment jsdom
// A receipt on a copy its builder made to send says its times in UTC, so the
// recipient reads the times the sender saw (capsule-viewer#618,
// evidencebook#1156); an own copy says them in the reader's zone.

import { afterEach, describe, expect, it } from "vitest";
import {
  FIXTURES,
  drawPage,
  moduleRegions,
  type Carrier,
  type Fixture,
} from "./helpers/receipt-deal-v1-pages.js";

const fixture = FIXTURES.find((f) => f.name === "ruled-dispute")!;

async function read(
  zone: string,
  copy: "shared" | undefined,
  carrier: Carrier = null,
): Promise<{ times: string[]; text: string }> {
  process.env["TZ"] = zone;
  const given: Fixture = {
    ...fixture,
    options: () => ({
      ...(fixture.options?.() ?? {}),
      ...(copy === undefined ? {} : { trust: { copy } }),
    }),
  };
  const regions = moduleRegions(await drawPage(given, carrier));
  expect(regions).toHaveLength(3);
  return {
    times: regions.flatMap((r) =>
      [...r.querySelectorAll("[data-time]")].map((n) => n.textContent ?? ""),
    ),
    text: regions.map((r) => r.textContent ?? "").join("\n"),
  };
}

const ZONE = process.env["TZ"];
afterEach(() => {
  if (ZONE === undefined) delete process.env["TZ"];
  else process.env["TZ"] = ZONE;
});

describe("receipt times on a sent copy", () => {
  it("a shared copy prints the same named-UTC times in UTC and Tokyo, and says so in its footer", async () => {
    const utc = await read("UTC", "shared");
    const tokyo = await read("Asia/Tokyo", "shared");
    expect(utc.times.length).toBeGreaterThan(0);
    expect(tokyo.times).toEqual(utc.times);
    for (const time of utc.times) expect(time).toMatch(/ UTC$/u);
    expect(tokyo.text).toContain("Times are in UTC.");
    expect(tokyo.text).not.toContain("Times are in your time zone.");
    expect(tokyo.text).not.toMatch(/GMT\+9/u);
  });

  it("the same copy without trust.copy still prints the reader's zone, so the test can tell them apart", async () => {
    const utc = await read("UTC", undefined);
    const tokyo = await read("Asia/Tokyo", undefined);
    expect(tokyo.times).not.toEqual(utc.times);
    expect(tokyo.times.join(" ")).toMatch(/GMT\+9/u);
    expect(tokyo.text).toContain("Times are in your time zone.");
  });

  it("a receipt carried in a shared report keeps the flag", async () => {
    const utc = await read("UTC", "shared", "report");
    const tokyo = await read("Asia/Tokyo", "shared", "report");
    expect(tokyo.times).toEqual(utc.times);
    expect(tokyo.text).not.toMatch(/GMT\+9/u);
  });
});
