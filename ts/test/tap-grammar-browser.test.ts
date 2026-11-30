// SPDX-License-Identifier: Apache-2.0
// The library's tap grammar on the drawn pages (capsule-viewer#713 step 2): every tappable element carries exactly one of a
// chevron (opens here), a pill (does something) or an arrow (goes elsewhere), and nothing that only informs carries one.
// Run in Chromium over the committed pages (the receipt in every mode and the History pages), with every disclosure open
// and every stamp opened, since the signal is a pseudo-element the DOM does not show.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium } from "./helpers/hang-ceiling.js";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..", "..");
const RECEIPTS = readdirSync(join(ROOT, "tests", "goldens"))
  .filter((f) => /^receipt-deal-v1-.*\.html$/u.test(f))
  .map((f) => join(ROOT, "tests", "goldens", f));
const HISTORY = readdirSync(join(here, "goldens", "history-view"))
  .filter((f) => f.endsWith(".html"))
  .map((f) => join(here, "goldens", "history-view", f));

function chromePath(): string | undefined {
  return [
    process.env.CHROME_PATH,
    process.env.AAC_CHROMIUM_PATH,
    chromium.executablePath(),
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  ].find((c) => c !== undefined && c !== "" && existsSync(c));
}
const executablePath = chromePath();

// The check, run in the page. A target's signals: the pseudo-elements of the target and of the children that carry its
// signal (the stamp's name span), classified as chevron (U+203A), arrow (U+2192 or U+2190) or neither; a pill is a button
// style. A link inside a summary is its own target: the parent's chevron is not counted for it.
const CHECK = `(() => {
  const TAP = "a[href], button, summary, [role=button]";
  const PILL = ".cv-rcpt-button, .cvh-button, .cvh-share-button";
  const INFORM = ".cv-rcpt-tag, .cv-rcpt-pill, .cv-rcpt-badge, .cv-rcpt-chip, .cv-rcpt-card, .cvh-tag, .cvh-badge, .cvh-tile, .cvh-pill, .cvh-sample-tag";
  const content = (el, which) => { const c = getComputedStyle(el, which).content; return c === "none" || c === "normal" || c === '""' ? "" : c; };
  const pseudo = (el) => [content(el, "::before"), content(el, "::after")].join("");
  const kinds = (el) => {
    const own = [el, ...el.querySelectorAll(".cv-rcpt-circle__name")].map(pseudo).join("");
    return { chevron: /\\u203a/iu.test(own), arrow: /[\\u2192\\u2190]/u.test(own), pill: el.matches(PILL) };
  };
  const bad = [];
  document.querySelectorAll("details").forEach((d) => { d.open = true; });
  document.querySelectorAll("button[aria-expanded]").forEach((b) => b.click());
  // The receipt module's own elements or the History page; the core's shell (a refused copy's banner) is not this step's.
  const root = document.querySelector("[data-receipt-module], .cv-history");
  if (root === null) return { checked: 0, bad };
  root.querySelectorAll(TAP).forEach((el) => {
    if (el.closest("[hidden]")) return;
    const k = kinds(el);
    const n = [k.chevron, k.arrow, k.pill].filter(Boolean).length;
    // a native marker would be a second signal
    if (el.tagName === "SUMMARY" && getComputedStyle(el).listStyleType !== "none") bad.push("native marker: " + el.textContent.trim().slice(0, 40));
    if (n !== 1) bad.push(el.tagName + "." + el.className + " has " + n + " signals: " + el.textContent.trim().slice(0, 40));
  });
  root.querySelectorAll(INFORM).forEach((el) => {
    if (el.closest(TAP) && !el.matches(TAP)) return;
    const k = kinds(el);
    if (k.chevron || k.arrow) bad.push("chip with a signal: " + el.className);
  });
  return { checked: root.querySelectorAll(TAP).length, bad };
})()`;

describe.skipIf(executablePath === undefined)(
  "tap grammar (#713 step 2)",
  () => {
    let browser: Browser;
    beforeAll(async () => {
      browser = await launchChromium({
        executablePath: executablePath!,
        args: ["--use-mock-keychain", "--password-store=basic"],
      });
    });
    afterAll(async () => {
      await browser?.close();
    });

    for (const [label, files] of [
      ["receipt", RECEIPTS],
      ["History", HISTORY],
    ] as const)
      it(`every ${label} page: exactly one signal on each tappable element, none on a chip`, async () => {
        expect(files.length).toBeGreaterThan(0);
        let tappable = 0;
        for (const file of files) {
          const tab = await browser.newPage({
            viewport: { width: 1280, height: 900 },
          });
          try {
            await tab.emulateMedia({ media: "screen" });
            await tab.goto(pathToFileURL(file).href);
            const got = (await tab.evaluate(CHECK)) as {
              checked: number;
              bad: string[];
            };
            expect(got.bad, file).toEqual([]);
            tappable += got.checked;
          } finally {
            await tab.close();
          }
        }
        expect(tappable).toBeGreaterThan(0);
      }, 240000);
  },
);
