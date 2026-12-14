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
import { TECHNICAL_DETAILS_REPORT_CSS } from "../src/technical-details.js";
import { launchChromium } from "./helpers/hang-ceiling.js";

// The core on a receipt page (capsule-viewer#489) in a real browser: the
// holder's x-deal-v1 keep copy with capsulectl's report, drawn by the page
// runtime and the deal receipt module under the page's CSP. The page settles
// with the module kept (the frame checks a browser runs after render pass),
// nothing is blocked, and the receipt's links to the core's check list open
// it, at L0 where it starts closed and at L2. Skipped where there is no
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

/** WCAG relative luminance of an `rgb(r, g, b)` computed colour. */
function luminance(rgb: string): number {
  const [r, g, b] = (rgb.match(/[\d.]+/gu) ?? []).slice(0, 3).map(Number) as [
    number,
    number,
    number,
  ];
  const lin = (c: number): number => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}
const ratio = (a: string, b: string): number => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [
    number,
    number,
  ];
  return (hi + 0.05) / (lo + 0.05);
};

describe.skipIf(executablePath === undefined)(
  "the receipt's technical-details headings are readable (#1495)",
  () => {
    let browser: Browser;
    let runtime = "";
    let directory = "";

    beforeAll(async () => {
      directory = mkdtempSync(join(tmpdir(), "aac-viewer-receipt-1495-"));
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

    for (const scheme of ["light", "dark"] as const)
      it(`the section's headings are ${scheme === "light" ? "at least 4.5:1 on the page" : "still the report page's #c2cad1"} in ${scheme}`, async () => {
        const page = await open("L2");
        try {
          await page.emulateMedia({ colorScheme: scheme });
          // The page capsulectl writes carries the section's report stylesheet, which sets --td-label to #8e8e93 on the
          // section and paints the headings with it, so the test puts the same stylesheet and its page marker in.
          await page.addStyleTag({ content: TECHNICAL_DETAILS_REPORT_CSS });
          await page.evaluate(() => {
            const marker = document.createElement("style");
            marker.setAttribute("data-report-page-css", "");
            document.getElementById("app")!.prepend(marker);
          });
          // A dark host declares the dark scheme (which turns the receipt's light-dark() tokens) and paints its own dark page.
          await page.evaluate((s) => {
            document.documentElement.style.colorScheme = s;
            if (s === "dark") document.body.style.background = "#14181c";
          }, scheme);
          const found = await page.evaluate(() => {
            const bg = (el: Element): string => {
              for (
                let n: Element | null = el;
                n !== null;
                n = n.parentElement
              ) {
                const c = getComputedStyle(n).backgroundColor;
                if (!/rgba?\(.*,\s*0\)$/u.test(c) && c !== "transparent")
                  return c;
              }
              return "rgb(255, 255, 255)";
            };
            return Array.from(
              document.querySelectorAll(
                "[data-receipt-module] [data-technical-details] :is(h3.td-h, .cv-record-body h4, .cv-record-body h5)",
              ),
            ).map((el) => ({
              text: el.textContent ?? "",
              color: getComputedStyle(el).color,
              background: bg(el),
            }));
          });
          expect(found.length).toBeGreaterThan(0);
          expect(found.map((f) => f.text).join("|")).toContain(
            "How it was checked",
          );
          for (const f of found) {
            if (scheme === "light")
              expect(
                ratio(f.color, f.background),
                `${f.text} ${f.color} on ${f.background}`,
              ).toBeGreaterThanOrEqual(4.5);
            else expect(f.color, f.text).toBe("rgb(194, 202, 209)");
          }
        } finally {
          await page.close();
        }
      });
  },
);
