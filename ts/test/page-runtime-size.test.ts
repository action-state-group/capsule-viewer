// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// The page runtime is carried in every report page, so its bytes are every
// page's bytes (#1284). Unminified it was 2.6 MB; minified it is 1.6 MB.
describe("the page runtime build (dist/evidence-graph.iife.js)", () => {
  const code = readFileSync(
    resolve(process.cwd(), "dist", "evidence-graph.iife.js"),
    "utf8",
  );

  it("is minified, under a ceiling that an unminified build breaks", () => {
    expect(Buffer.byteLength(code)).toBeLessThan(2_000_000);
    // esbuild's minifier writes the member with no space; the unminified
    // build wrote `viewerVersion: "`.
    expect(code).toMatch(/viewerVersion:"\d/u);
  });

  it("names the packages it bundles, for go/pageruntime's notices test", () => {
    const listed = /^\/\* bundled-packages: ([^*]*) \*\/$/mu.exec(code);
    expect(listed).not.toBeNull();
    const names = listed![1]!.split(", ");
    expect(names).toContain("cborg");
    expect(names).toContain("@action-state-group/agent-action-capsule");
  });
});
