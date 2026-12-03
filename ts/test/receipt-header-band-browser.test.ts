// SPDX-License-Identifier: Apache-2.0
import { createHash } from "node:crypto";
import {
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { build } from "esbuild";
import { chromium, type Browser, type Page } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  emitEvidenceGraphHtml,
  escapeJsonForHtmlScript,
} from "../src/emitter.js";
import { launchChromium } from "./helpers/hang-ceiling.js";

// The receipt page's header block (capsule-viewer#873) in a real browser: the
// holder's x-deal-v1 keep copy with capsulectl's report, drawn by the page
// runtime and the deal receipt module under the page's CSP. The "ORDER
// RECEIPT" label with its pill and the "Your copy as of" line sit on the page's
// own background, with no band of their own: the same effective background as
// the page and as the verification bars the outer page draws around the module
// (the bars the module may not restyle). The label and the line start where the
// card's text starts, and the bars span the card's width, at 1280 and 390
// pixels, light and dark. The module scripts of all five receipt kinds carry
// the same stylesheet, which paints no paper. Skipped where there is no
// Chromium.

function browserPath(): string | undefined {
  const candidates = [
    process.env.AAC_CHROMIUM_PATH,
    chromium.executablePath(),
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ];
  return candidates.find(
    (candidate) =>
      candidate !== undefined && candidate !== "" && existsSync(candidate),
  );
}

const executablePath = browserPath();
const hex = (value: string): string =>
  createHash("sha256").update(value, "utf8").digest("hex");
type Obj = Record<string, unknown>;
const repo = (...parts: string[]): string =>
  readFileSync(resolve(process.cwd(), "..", ...parts), "utf8");
const DEAL_MODULE = repo("go", "receipt", "receipt_deal.js");
const DEAL_MANIFEST = JSON.parse(
  repo("go", "receipt", "manifest-deal.json"),
) as {
  executable: { style_sha256: string[] };
};
const KEEP = JSON.parse(
  repo("tests", "testdata", "deal-v1", "keep-copy.bundle.json"),
) as Obj;
const report = (): Obj => {
  const r = JSON.parse(
    repo("tests", "testdata", "deal-v1", "keep-copy.verify.json"),
  ) as Obj;
  (r["extensions"] as Obj[]).find((e) => e["kind"] === "x-deal-v1")![
    "witnessed"
  ] = { status: "verified", witness: "W", at: "2026-11-25T14:41:19Z" };
  return r;
};

describe.skipIf(executablePath === undefined)(
  "a receipt page's header block in a browser (#873)",
  () => {
    let browser: Browser;
    let runtime = "";
    let directory = "";

    beforeAll(async () => {
      directory = mkdtempSync(join(tmpdir(), "aac-viewer-receipt-core-"));
      browser = await launchChromium({ executablePath: executablePath! });
      const result = await build({
        entryPoints: ["src/browser.ts"],
        bundle: true,
        format: "iife",
        globalName: "EvidenceGraph",
        footer: {
          js: "globalThis.renderEvidenceGraph = EvidenceGraph.renderEvidenceGraph;",
        },
        write: false,
      });
      runtime = result.outputFiles[0]!.text;
    });

    afterAll(async () => {
      await browser?.close();
      if (directory !== "") rmSync(directory, { recursive: true, force: true });
    });

    async function open(depth: "L0" | "L2"): Promise<Page> {
      const html = emitEvidenceGraphHtml(KEEP, runtime, {
        coreRuntimeSha256: hex(runtime),
        modules: [
          {
            code: DEAL_MODULE,
            sha256: hex(DEAL_MODULE),
            styleSha256: DEAL_MANIFEST.executable.style_sha256,
          },
        ],
        bootstrap: `const REPORT = ${escapeJsonForHtmlScript(JSON.stringify(report()))}; window.__drawn = renderEvidenceGraph(window.__BUNDLE__, document.getElementById("app"), undefined, { depth: '${depth}', verifierReport: REPORT });`,
      });
      const page = await browser.newPage();
      await page.addInitScript(() => {
        const seen: string[] = [];
        (globalThis as unknown as { __violations: string[] }).__violations =
          seen;
        document.addEventListener("securitypolicyviolation", (event) =>
          seen.push(`${event.effectiveDirective} ${event.blockedURI}`),
        );
      });
      const file = join(directory, `page-${depth}.html`);
      writeFileSync(file, html);
      await page.goto(`file://${file}`);
      // The render, the settled frame checks included.
      await page.evaluate(
        () => (globalThis as unknown as { __drawn: Promise<void> }).__drawn,
      );
      return page;
    }

    type Box = { left: number; right: number };
    for (const scheme of ["light", "dark"] as const)
      for (const width of [1280, 390] as const)
        it(`draws the header block on the page's own background, inset like the card, in ${scheme} at ${width}px`, async () => {
          const page = await open("L0");
          try {
            await page.setViewportSize({ width, height: 900 });
            await page.emulateMedia({ colorScheme: scheme });
            // A host that declares the dark scheme turns the receipt's light-dark() tokens.
            await page.evaluate((s) => {
              document.documentElement.style.colorScheme = s;
            }, scheme);
            const got = await page.evaluate(() => {
              const effective = (node: Element): string => {
                for (
                  let at: Element | null = node;
                  at !== null;
                  at = at.parentElement
                ) {
                  const color = getComputedStyle(at).backgroundColor;
                  if (color !== "rgba(0, 0, 0, 0)" && color !== "transparent")
                    return color;
                }
                return "canvas";
              };
              const textLeft = (node: Element): number => {
                const range = document.createRange();
                range.selectNodeContents(node);
                return range.getBoundingClientRect().left;
              };
              const box = (node: Element): { left: number; right: number } => {
                const r = node.getBoundingClientRect();
                return { left: r.left, right: r.right };
              };
              const module = document.querySelector(
                '[data-receipt-module="capsuleviewer.receipt.deal/v1"]',
              )!;
              const header = module.querySelector('[data-surface="header"]')!;
              const asof = module.querySelector('[data-surface="asof"]')!;
              const card = module.querySelector(".cv-rcpt-panel")!;
              const bars = [...document.querySelectorAll(".cv-shell-bar")];
              return {
                pageBackground: effective(document.body),
                moduleOwn: getComputedStyle(module).backgroundColor,
                header: effective(header),
                asof: effective(asof),
                bars: bars.map(effective),
                barCount: bars.length,
                barBoxes: bars.map(box),
                headerText: textLeft(header.querySelector(".cv-rcpt-title")!),
                asofText: textLeft(asof),
                cardText: textLeft(card.firstElementChild!),
                cardBox: box(card),
                pillInsideModule:
                  module.querySelector("[data-verify]") !== null,
              };
            });
            // One background: nothing between the page and the header block paints.
            expect(got.moduleOwn).toBe("rgba(0, 0, 0, 0)");
            expect(got.header).toBe(got.pageBackground);
            expect(got.asof).toBe(got.pageBackground);
            // The "Unchanged since it was sealed" pill's bars, drawn by the outer page, sit on it too.
            expect(got.barCount).toBeGreaterThan(0);
            for (const bar of got.bars) expect(bar).toBe(got.pageBackground);
            expect(got.pillInsideModule).toBe(false);
            // The label and the as-of line start where the card's own text starts (its padding and border).
            expect(Math.abs(got.headerText - got.cardText)).toBeLessThan(0.5);
            expect(Math.abs(got.asofText - got.cardText)).toBeLessThan(0.5);
            expect(got.cardText - got.cardBox.left).toBeGreaterThan(16);
            // The bars span the card's width: the pill ends at the card's edge.
            for (const bar of got.barBoxes as Box[]) {
              expect(Math.abs(bar.left - got.cardBox.left)).toBeLessThan(0.5);
              expect(Math.abs(bar.right - got.cardBox.right)).toBeLessThan(0.5);
            }
          } finally {
            await page.close();
          }
        });

    it("keeps the paper off the module root in every receipt kind's script", () => {
      for (const kind of [
        "deal",
        "seller",
        "provider",
        "bilateral",
        "unilateral",
      ]) {
        const script = repo("go", "receipt", `receipt_${kind}.js`);
        // The stylesheet is embedded as a JSON string literal.
        const literal = /var RECEIPT_CSS = ("(?:[^"\\]|\\.)*");/.exec(script);
        expect(literal, kind).not.toBeNull();
        const css = JSON.parse(literal![1]!) as string;
        const root = '[data-receipt-module="capsuleviewer.receipt.deal/v1"]';
        expect(css, kind).toContain(`${root} { background: transparent; }`);
        expect(css, kind).not.toMatch(
          /\] \{ background: var\(--cv-color-paper\)/,
        );
      }
    });
  },
);
