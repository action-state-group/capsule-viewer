// SPDX-License-Identifier: Apache-2.0
// The three stamps on a connecting line (capsule-viewer#713 step 3), read in Chromium over every committed x-deal-v1 receipt
// page: 56px opaque discs, a line between neighbouring discs that runs from one centre to the next and is solid exactly while
// every stamp so far is reached (passed or reported), the state word shown under the name and the tip hint still hidden.
import { existsSync, readdirSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL, fileURLToPath } from "node:url";
import { chromium, type Browser } from "playwright-core";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { launchChromium } from "./helpers/hang-ceiling.js";

const here = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(here, "..", "..");
const PAGES = readdirSync(join(ROOT, "tests", "goldens"))
  .filter((f) => /^receipt-deal-v1-.*\.html$/u.test(f))
  .map((f) => join(ROOT, "tests", "goldens", f));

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

const READ = `(() => {
  const out = { stamps: [], problems: [] };
  const lis = [...document.querySelectorAll('[data-receipt-module] .cv-rcpt-circles .cv-rcpt-circle')];
  const reached = (li) => li.classList.contains("cv-rcpt-circle--passed") || li.classList.contains("cv-rcpt-circle--reported");
  let prefix = true;
  lis.forEach((li, i) => {
    const disc = li.querySelector(".cv-rcpt-circle__disc");
    const dr = disc.getBoundingClientRect();
    const ds = getComputedStyle(disc);
    prefix = prefix && reached(li);
    const state = [...li.classList].find((c) => c.startsWith("cv-rcpt-circle--") && c !== "cv-rcpt-circle--joined");
    const name = li.querySelector(".cv-rcpt-circle__name");
    const word = name && name.nextElementSibling;
    const tip = li.querySelector(".cv-rcpt-circle__button").lastElementChild;
    const wr = word ? word.getBoundingClientRect() : null;
    const tr = tip ? tip.getBoundingClientRect() : null;
    const line = i > 0 ? getComputedStyle(li, "::before") : null;
    let dist = null;
    if (i > 0) { const pr = lis[i - 1].querySelector(".cv-rcpt-circle__disc").getBoundingClientRect(); dist = (dr.left + dr.width / 2) - (pr.left + pr.width / 2); }
    const bg = ds.backgroundColor.match(/[\\d.]+/gu).map(Number);
    out.stamps.push({
      state, joined: li.classList.contains("cv-rcpt-circle--joined"), expectJoined: i > 0 && prefix,
      disc: [Math.round(dr.width), Math.round(dr.height)], opaque: bg.length < 4 || bg[3] === 1,
      line: line && { style: line.borderTopStyle, width: parseFloat(line.width), left: parseFloat(line.left), li: li.getBoundingClientRect().width, dist },
      wordShown: !!wr && wr.width > 10 && wr.height > 6, tipHidden: !!tr && tr.width <= 2 && tr.height <= 2,
    });
  });
  return out;
})()`;

describe.skipIf(executablePath === undefined)(
  "stamps on a line (#713 step 3)",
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

    for (const width of [393, 1280])
      it(`at ${width}px every receipt page: 56px opaque discs, the line joins centre to centre and is solid exactly while every stamp so far is reached, the state word shows`, async () => {
        let stamps = 0;
        let solid = 0;
        let dashed = 0;
        for (const file of PAGES) {
          const tab = await browser.newPage({
            viewport: { width, height: 900 },
          });
          try {
            await tab.emulateMedia({ media: "screen" });
            await tab.goto(pathToFileURL(file).href);
            const got = (await tab.evaluate(READ)) as {
              stamps: {
                state: string;
                joined: boolean;
                expectJoined: boolean;
                disc: number[];
                opaque: boolean;
                line: {
                  style: string;
                  width: number;
                  left: number;
                  li: number;
                  dist: number;
                } | null;
                wordShown: boolean;
                tipHidden: boolean;
              }[];
            };
            for (const s of got.stamps) {
              stamps += 1;
              expect(s.disc, `${file} ${s.state}`).toEqual([56, 56]);
              expect(s.opaque, `${file} ${s.state} disc is opaque`).toBe(true);
              expect(s.wordShown, `${file} ${s.state} state word`).toBe(true);
              expect(
                s.tipHidden,
                `${file} ${s.state} tip hint stays hidden`,
              ).toBe(true);
              expect(s.joined, `${file} ${s.state} joined`).toBe(
                s.expectJoined,
              );
              if (s.line !== null) {
                expect(s.line.style, `${file} ${s.state} line`).toBe(
                  s.joined ? "solid" : "dashed",
                );
                // from the previous disc's centre to this one's
                expect(
                  Math.abs(s.line.width - s.line.dist),
                  `${file} line width`,
                ).toBeLessThan(1.5);
                expect(
                  Math.abs(s.line.left + s.line.width - s.line.li / 2),
                  `${file} line ends at the disc's centre`,
                ).toBeLessThan(1.5);
                if (s.joined) solid += 1;
                else dashed += 1;
              }
            }
          } finally {
            await tab.close();
          }
        }
        expect(stamps).toBeGreaterThan(0);
        expect(solid).toBeGreaterThan(0);
        expect(dashed).toBeGreaterThan(0);
      }, 240000);
  },
);
