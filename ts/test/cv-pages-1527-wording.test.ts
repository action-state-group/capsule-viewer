// SPDX-License-Identifier: Apache-2.0
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

// capsule-viewer#1527 items 1 and 2: the History view's sharing line states its rule once, and every count of sealed
// entries says it covers every entry in the node's log, never only deals or records.
const words = (
  JSON.parse(
    readFileSync(
      resolve(process.cwd(), "src", "wording", "history-view.en.json"),
      "utf8",
    ),
  ) as { entries: Record<string, string> }
).entries;

describe("the History view's sharing and entry-count words (#1527)", () => {
  it("the Service History sharing line says who does not get it, with no bare 'off'", () => {
    const line = words["shares.standard.off"]!;
    expect(line).toContain("Anyone else does not get it.");
    expect(line).not.toMatch(/\boff\b/u);
  });
  it("the no-deals count says the entries are of any kind, and the meaning says every entry", () => {
    expect(words["hero.none.shown.chain.other"]).toContain("of any kind");
    expect(words["hero.none.shown.chain.one"]).toContain("of any kind");
    expect(words["chain.entry.meaning"]).toContain(
      "every entry the node sealed",
    );
  });
  it("the title and the technical-details heading name the node's key a signing key, never a bare node (item 3)", () => {
    expect(words["header.title.node"]).toBe("History · signing key {node}");
    expect(words["header.title.node.named"]).toBe(
      "History · signing key {node} · {name}",
    );
    expect(words["technical.about.node"]).toBe("Signing key");
  });
});
