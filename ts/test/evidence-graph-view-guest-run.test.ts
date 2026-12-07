// SPDX-License-Identifier: BSD-3-Clause
// @vitest-environment jsdom

// capsule-viewer#1110: `renderEvidenceGraph`'s `guestRun` option reaches the
// deal receipt module; a value that is not a boolean is refused before
// anything is drawn, never read as the default page.

import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createPresentationRegistry,
  renderEvidenceGraph,
  type RenderEvidenceGraphOptions,
} from "../src/evidence-graph-view.js";
import { receiptModules } from "../src/receipt.js";
import { FIXTURES } from "./helpers/receipt-deal-v1-pages.js";

const fixture = FIXTURES.find((f) => f.name === "keep-copy")!;

function options(extra: object): RenderEvidenceGraphOptions {
  const registry = createPresentationRegistry();
  for (const m of receiptModules()) registry.register(m);
  return { registry, verifierReport: fixture.report(), ...extra };
}

const root = (): HTMLElement => {
  const el = document.createElement("main");
  el.append(document.createTextNode("before"));
  document.body.append(el);
  return el;
};

const sentence = (el: HTMLElement): string | undefined =>
  el.querySelector("[data-no-dispute]")?.textContent ?? undefined;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("the guestRun option", () => {
  it("true says a guest run takes no dispute; false and absent draw the default page", async () => {
    for (const [extra, said] of [
      [{ guestRun: true }, "You cannot dispute a deal in the guest run."],
      [{ guestRun: false }, undefined],
      [{}, undefined],
    ] as const) {
      const el = root();
      await renderEvidenceGraph(
        fixture.bundle(),
        el,
        undefined,
        options(extra),
      );
      expect(el.querySelector("[data-top-line]")).not.toBeNull();
      expect(sentence(el)).toBe(said);
    }
  });

  it("is read once, so a later change by the caller changes nothing", async () => {
    const el = root();
    const given = options({ guestRun: true }) as { guestRun?: boolean };
    const drawing = renderEvidenceGraph(fixture.bundle(), el, undefined, given);
    given.guestRun = false;
    await drawing;
    expect(sentence(el)).toBe("You cannot dispute a deal in the guest run.");
  });

  it("refuses any other value and leaves the page untouched, with or without Web Crypto", async () => {
    for (const digest of [true, false]) {
      if (!digest) vi.stubGlobal("crypto", undefined);
      for (const bad of [null, "true", "false", 1, 0, {}]) {
        const el = root();
        await expect(
          renderEvidenceGraph(
            fixture.bundle(),
            el,
            undefined,
            options({ guestRun: bad }),
          ),
        ).rejects.toThrow(TypeError);
        expect(el.innerHTML).toBe("before");
      }
    }
  });
});
