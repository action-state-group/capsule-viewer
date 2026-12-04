# Case-set report pages: visual redesign (design note)

Status: step 1 of 2 of capsule-viewer#963, for Steven's approval through Sherlock2. Step 2 builds it in the page
runtime after approval. Nothing here changes code: the mockups are today's pages with one stylesheet added.

The four pages are the outcome report quickstart's (evidencebook-skills#754, `demo/quickstart/RUNBOOK.md`): the airline
support outcomes report and the EU AI Act obligations report, each for the week of 3 to 9 November 2025 and for the
whole month.

## Sources

- **The bar.** Ethan, 2026-12-04, on the airline week and month pages built from evidencebook c4de0c80 with
  capsule-viewer at ed9b0902: "现在这个排版难看透了，像 90 年代的网页" (the layout looks terrible, like a 1990s web page),
  then "go" to this redesign (#963 body). Earlier: "这个看起来排版很成问题啊" (#942), and "report 的 ui 记得 fix，尤其 EU ai
  act" (evidencebook-skills#754).
- **Structure, kept as ruled.** One column, the duplicated block removed, one calendar whose whole day tiles open the
  day (#942, as built in `contract-report-layout.md`); the EU AI Act page's six blocks (#943, Steven's 2026-11-22
  design; the page as built approved, ops company-oss u710, 2026-12-03).
- **Look inputs.** The design target `docs/design-targets/outcomes-report-sample.html` (the current target, ops
  company-oss u691 and u697); Steven's EU AI Act design (private: never copied into a public repository, ops
  company-oss u697 and u698; read as input only); system fonts only (ops company-oss u670); no compliance verdict and
  no percentage (ops company-oss u687).
- **The asg-tester's hand look** of the four pages, 2026-12-04, NOT PASS: #963 comment 7405881234
  (https://github.com/action-state-group/capsule-viewer/issues/963#issuecomment-7405881234). Its look findings
  (P2 3 to 9, P3 10 to 14) are design input here; its two structural findings (P1 1 and P1 2) are drawn both ways
  for Ethan to choose (section 6).
- **Plan review.** Codex, round 0 (session 01a24025-31d0-7312-9327-e5824a37d857): eight findings, all taken (the frame
  guard, painted contrast, real Tab order, token consumers, render readiness, day sections in the comparison, the
  committed files, the target side-by-side).

## 1. The mockups

`report-visual-redesign/` holds:

- `report-redesign.css`, the proposed look, and `report-redesign-moved.css`, option B of section 6;
- `build-mockups.py`, which writes each mockup from its baseline page;
- `png/<page>-{baseline,mockup,moved}-{393,1280}-first.png`, the first screen (900 px tall) of each page today, with
  option A and with option B; `png/<page>-mockup-{393,1280}-day.png`, the first day opened from the calendar;
  `png/outcomes-target-{393,1280}-first.png`, the design target's first screen for the side by side. 1440 px is left
  out: the column is 1080 px wide, so 1440 draws the 1280 layout with wider margins (every mockup is the same height at both widths, section 5). The PNGs are quantized to 128
  colours;
- `shoot.mjs`, `compare.mjs` and `target.mjs`, the scripts that took the screenshots and ran the checks of section 5,
  with their outputs (`checks/*.json`, `compare/*.json`).

The eight mockup pages themselves (four pages, option A and option B) are not committed. Each is 5 to 15 MB because it
carries its bundle, and they can be regenerated: `build-mockups.py BASELINE OUT` writes option A and
`build-mockups.py BASELINE OUT --variant moved` writes option B, from baselines built by the recipe below. On
2026-12-04 a rebuild of all eight matched the pages screenshotted here byte for byte. Each mockup is a single
self-contained page that opens offline and verifies as the real page does.

How they are made (`report-visual-redesign/build-mockups.py`): the baseline page gets `class="rpt-case-set"` on its
`<body>`, a "Design mockup" label as the first element of `<body>`, the stylesheet `report-redesign.css` (plus
`report-redesign-moved.css` for option B) as one `<style>` at the end of `<head>`, and that style's sha256 in the
page's CSP `style-src`. Nothing else changes: the bundle, the runtime and every script are byte for byte the
baseline's (the script refuses to write otherwise), so the mockup checks its own records exactly as the page does.

The stylesheet sits in `<head>` on purpose. The runtime compares the core's frame (the seal bar, its witness line,
the aggregate strip, the check counts and the core identity) as drawn before and after the report module renders,
and discards the module ("The presentation for this bundle failed") when their look changed in between
(`ts/src/evidence-graph-view.ts`, `looks` and `sameLook`). A style placed at the end of `<body>` is parsed after the
runtime's script has taken its first look, so every page fell back; in `<head>` it applies to both looks. Step 2
changes these parts' own stylesheets (`core-strip.ts`, the shell), which the guard reads the same way.

The baselines were built for this note at evidencebook c4de0c80 (capsulectl-book, capsule-viewer/go pinned at
ed9b0902), capsule-cli 83a2b0b (capsulectl) and evidencebook-skills f9428b5, mock judge, by evidencebook-skills
`tests/quickstart_guide.sh`, the RUNBOOK's commands (`QUICKSTART-GUIDE: PASS`): airline with `--payloads selected`, EU
with `--payloads none`; all four VALID. The baseline pages are not committed either; their first screens are.

Screenshots and checks ran in `ci/visual/run.sh`'s render environment (the pinned Playwright 1.64.0 image, its
Chromium, `ci/visual/fonts.conf`), offline, at a 900 px tall viewport, scale 1, reduced motion, after the seal bar left
"checking", `document.fonts.ready` and two frames. That font configuration draws every system face in Liberation
Sans or Serif, so a Mac shows the same layout in San Francisco with slightly different line breaks.

## 2. The look

The redesign keeps the brand palette of the design target (navy, gold, cream, the ok, bad and person pairs) and
changes everything that made the pages look dated: serif headings, raw browser controls, default blue underlined
links, a white page with boxes inside boxes, ten different greys, and every day of the month printed open.

- **Type.** One system sans stack for everything (`system-ui, -apple-system, "Segoe UI", Roboto, ...`; ops u670): no
  Georgia headings, no serif numbers. A small scale: 26 px title, 20 px section heads, 17 px card heads, 15 px body
  (1.55 line height), 13.5 and 12.5 px secondary text, 11.5 px uppercase labels with 0.06 em tracking. Counts are 30 px
  bold tabular figures (26 px on a phone).
- **Page.** A light grey page (`#f4f5f7`) with every block a white card (12 px radius, 1 px warm border, a two-layer
  soft shadow), 16 px apart, on the #942 column (1080 px, one left edge). Inside a card 28 px of padding (18 px on a
  phone).
- **Colour.** Status colours only where a status is: met green, not met red, could not decide a neutral grey-brown,
  judged violet, recomputed blue. Every text pair is at least WCAG AA (section 3).
- **Calendar.** Day tiles 92 px tall with the day number, the count large, the judged line and a bar; the scale shown
  by a tinted tile with a 3 px top edge in the status colour; hover and focus outline the tile. A Week column at the
  right holds the person's check (tester P2 4; label for Sherlock2, section 7).
- **Day sections** (tester P2 3, #948). Closed until a tile opens one, as in the target: a day's section shows only
  when it is the page's target (the tile's link). Opened, it is a panel with the day's heading, its conversations as
  chips, its counts in the page's type (no 16 px monospace), "Show evidence" as small pill buttons and the record
  digests in a quiet 11.5 px monospace table.
- **Not-met rows.** The core's list of failed rows becomes a row of red chips, each still the link it was.
- **Tables.** Uppercase 11.5 px headers over a single rule, 12 to 14 px row padding, light row rules, the counts in
  status colour, row hover.
- **Producer's words** (tester P3 10). Roman, not italic (Steven's EU design is roman); a producer block keeps its
  mark as a 2 px violet rule at its left edge instead of italics. This changes how the legend's "producer" mark looks
  (section 7).
- **Cards of the EU page.** Header card with pins as bordered chips; the two-report framing with the recomputed box in
  blue and the judged box in violet; four tiles with sans counts; obligation cards with a monospace article badge,
  the method box dashed, each test row its own bordered row with a left edge in its method's colour, "Drill into
  the sealed sessions" as a pill button.
- **Unchanged on purpose.** The grey square mark of the core (open with Steven, #942 thread); the seal bar's and the
  witness line's layout (the core's frame); every word, element and order (checked, section 5).

## 3. Tokens

Step 2 adds a `report` group to `tokens/tokens.json`. `scripts/gen-tokens.py` writes it as one generated constant
(`REPORT_TOKENS_CSS` in a new `ts/src/report-tokens.generated.ts`) that declares the `--rpt-*` properties on the
case-set scope, and the report stylesheets read only those. The values, exactly as the mockups use them
(`report-redesign.css`, first block):

| Token | Value | Use |
| --- | --- | --- |
| `--rpt-page` | `#f4f5f7` | the page behind the cards |
| `--rpt-surface` | `#ffffff` | cards, tiles |
| `--rpt-sunken` | `#f8f7f4` | panels inside a card (an open day, the method box, chips) |
| `--rpt-line`, `--rpt-line-strong` | `#e4e1da`, `#cfcac0` | card borders; table head rules |
| `--rpt-ink`, `--rpt-ink-2`, `--rpt-muted` | `#1f2733`, `#3f4856`, `#5f6877` | text, secondary text, labels |
| `--rpt-brand` | `#232f42` | headings, the article badge |
| `--rpt-accent`, `--rpt-accent-bg`, `--rpt-accent-ink` | `#e8a33d`, `#fdf4e3`, `#855408` | gold edges (never text); the mock mark; the producer's note |
| `--rpt-link` | `#24548a` | links, toggles, the focus ring |
| `--rpt-ok`, `--rpt-ok-bg` | `#2a7453`, `#e8f3ed` | met |
| `--rpt-bad`, `--rpt-bad-bg` | `#b0412b`, `#fbece8` | not met |
| `--rpt-open`, `--rpt-open-bg` | `#6b5a2e`, `#f6f1e4` | could not decide, reported but not checked |
| `--rpt-person`, `--rpt-person-bg` | `#5b4ba0`, `#efecf8` | judged, a person's check |
| `--rpt-recomputed`, `--rpt-recomputed-bg` | `#2b5a85`, `#e8eff6` | recomputed |
| `--rpt-core` | `#1f5c99` | the core's own words (legend mark, unchanged) |
| `--rpt-font`, `--rpt-mono` | the kit's system stacks | all text; digests |
| `--rpt-fs-2xs` ... `--rpt-fs-num` | 11.5, 12.5, 13.5, 15, 17, 20, 26, 30 px | the type scale |
| `--rpt-lh` | 1.55 | body line height |
| `--rpt-radius-card`, `--rpt-radius-tile`, `--rpt-radius-chip` | 12 px, 10 px, 999px | cards, tiles, chips |
| `--rpt-shadow` | two soft layers | cards |
| `--rpt-gap`, `--rpt-pad` | 16 px, 28 px (18 px under 640 px) | between cards, inside a card |

The frames' own palette variables keep their names; on a case-set page `--slate` and `--ink` read `--rpt-muted` and
`--rpt-ink`, so the older rules that say `var(--slate)` paint in an AA colour too.

Contrast of the pairs the design sets (WCAG relative luminance; 4.5:1 is AA for text under 24 px):

| Text | On | Ratio |
| --- | --- | --- |
| `--rpt-ink` #1f2733 | surface #ffffff | 15.04:1 |
| `--rpt-ink-2` #3f4856 | surface | 9.24:1 |
| `--rpt-muted` #5f6877 | surface / sunken / page / bad-bg | 5.63 / 5.25 / 5.16 / 4.89:1 |
| `--rpt-link` #24548a | surface / sunken | 7.75 / 7.23:1 |
| `--rpt-ok` #2a7453 | ok-bg / the seal bar's green #e3f1ea | 4.96 / 4.85:1 |
| `--rpt-bad` #b0412b, chip ink #8f3422 | bad-bg | 5.02, 6.81:1 |
| `--rpt-open` #6b5a2e | open-bg | 5.95:1 |
| `--rpt-person` #5b4ba0 | person-bg | 6.09:1 |
| `--rpt-recomputed` #2b5a85 | recomputed-bg | 6.24:1 |
| `--rpt-accent-ink` #855408 | accent-bg | 5.88:1 |

Today's pages fail some pairs: the calendar's day numbers and many labels are slate #6b7482 on red, gold and green
panels (3.91:1 on #f8e6e1), and the seal bar's "Unchanged since it was sealed" is #2e7d5b on #e3f1ea (4.29:1). The
checks in section 5 measure the colours the browser actually paints, inherited and composited, on every visible
text run.

### Every consumer of a touched token

The `report` group is new, so no existing consumer reads it. What step 2 touches, and why each other consumer stays
as it is:

| Token source | Consumers today | In step 2 |
| --- | --- | --- |
| `tokens.json` `report` (new) → `report-tokens.generated.ts` | none yet | read by the case-set scope only: `outcome-report-styles.ts` (`.oi`), `compliance-styles.ts` (`.cc`), `chart-view.ts` (`.cv-charts`), `core-strip.ts` (`.cv-strip`, `.cv-counts`, `.cv-core-id`), `report-front-styles.ts`, `report-levels.ts`, `report-legend.ts`, `case-tiles.ts`, and the shell rules for the case-set notice and the seal bar |
| `palette` → `frame-tokens.generated.ts` (`OUTCOME_FRAME_VARS`, `COMPLIANCE_FRAME_VARS`) | `.oi`, `.cv-strip`, `.cv-charts` (outcome vars); `.cc`, `.gr` the generic contract report (compliance vars) | values unchanged. On the case-set scope `--slate` and `--ink` are overridden to the report tokens; `.gr`, the single-Result report and every page without the scope keep today's values |
| `shell` → `--aac-*` in `go/emitter/shell.html` and `ts/src/emitter-shell.html` (`--aac-report-width`, `-gutter`, `-box`, `--aac-ok`, `--aac-ok-bg`, `--aac-page-bg`, ...) | every page the emitter writes: the seal bar, the Checked fold, the case-set notice (`.aac-banner`), the report column, `report-page-styles.ts`'s hints, legend and row details, the generic report's `--inset` | values unchanged. The notice's and the seal bar's case-set look is added as rules under the case-set scope, so receipts, the single-Result report and the generic contract report keep theirs |
| `kit` / `kit-dark` → `kit.css`, `kit-dark.css`, `tokens.py` | the receipt modules (`go/receipt`) | untouched |
| `kit` → `history-view-tokens.generated.ts` | the History page | untouched |
| none (literal colours in `studio-view.ts`) | the studio home | untouched |

The case-set scope is a class the emitter puts on `<body>` (the mockups' `rpt-case-set`) when the page shows a case
set, the same condition that draws the case-set notice today; static from the first byte, so the frame guard reads
the same look before and after the module renders. The single-Result report and the generic contract report, which
share the #942 layout, keep today's look in step 2 on purpose: their bundles and goldens are other pages, and moving
them is a separate change if Steven wants one look everywhere (section 7).

## 4. Per component, for step 2

Each line is a change to the named stylesheet, read from `report-redesign.css` (the mockup), with its literal colours
replaced by `--rpt-*` tokens.

| Component | File | Change |
| --- | --- | --- |
| Case-set notice | shell (`emitter-shell.html`, Go `shell.html`) | in the column, white card, green left edge, lead sentence 15 px bold, the rest 13.5 px secondary |
| Title | `report-view-render.ts` header rule (shell) | 26 px bold navy sans |
| Aggregate strip, check counts, not-met rows, core identity | `core-strip.ts` | white card; tiles with a 3 px status top edge and 30 px sans counts; not-met rows as red chips; identity 11.5 px |
| Opening line | `report-front-styles.ts` | 17 px semibold |
| Seal bar, witness line | shell | 12 px radius and the card shadow; verified text `--rpt-ok` (AA) |
| Outcomes card (case tiles, title, what was checked, result lines, footnotes) | `outcome-report-styles.ts`, `case-tiles.ts` | sans headings; labels 11.5 px uppercase; meta rows ruled; footnotes 12.5 px |
| Calendar card and tiles | `chart-view.ts` | caption as the card title; tiles 92 px, tinted with a status top edge; day number bold; count 20 px; the Week column |
| Day sections | `chart-view.ts` | hidden unless targeted (shown in print); sunken panel; chips; lanes in sans; evidence pills; digest table |
| Rules and tests tables | `outcome-report-styles.ts`, `compliance-styles.ts` | header and group rules; padding; status-coloured counts; row hover |
| Spot checks, trust card, check yourself | `report-front-styles.ts`, `report-levels.ts` | card padding; tinted trust pills; plain row list |
| Producer's note | `outcome-report-styles.ts` | a quiet gold card |
| Proofs fold, legend, closing line | `report-levels.ts`, `report-legend.ts` | card summary; legend left-aligned; producer mark roman with a left rule |
| EU header, two reports, tiles, obligation cards, judge matrix, findings, calendar marks | `compliance-styles.ts` | as section 2; calendar marks 11.5 px, wrapping, never clipped |

Tests step 2 updates or adds: the pixel goldens of the report pages (`ts/test/visual/`), the frame-guard browser test
on a case-set page with the new core styles, a token-only check for the report stylesheets like
`ts/test/token-only-styles.test.ts` (today it covers receipt and History only), and the hand look at Steven's bar.

## 5. Checks and the block-by-block comparison

<!-- BEGIN GENERATED CHECKS -->
Run by `report-visual-redesign/shoot.mjs` and `compare.mjs` in the render environment of section 1, 2026-12-04, on
the baseline pages and on the mockups as committed (option A) and with option B. Each run loads the page from a
fresh context with no fragment, offline. To run them again, put the pages in `<dir>/pages/{baseline,mockup,moved}/`,
`report-visual-redesign/*.mjs` in `<dir>/shoot/` and `ci/visual/fonts.conf` in `<dir>/`, then run
`node shoot.mjs /w/pages/mockup /w/shots/mockup airline-week airline-month eu-week eu-month` (and the same for
`baseline` and `moved`, then `compare.mjs BASE MOCK OUT WIDTH`) in `$VISUAL_IMAGE` from `ci/visual/env`, with `<dir>`
mounted at `/w` and `FONTCONFIG_FILE=/w/fonts.conf`.

- **Opens offline.** Every page loaded with the browser context offline: no request left the page, no CSP violation
  and no console error, and the seal bar reached "verified" (the bundle's own check ran) with no presentation-failed
  refusal and the report root drawn.
- **One calendar, mouse and keyboard.** Each page has one calendar. Mouse: a click on the lower part of the first
  linked day tile (not its number) sets the day's fragment, shows that day's section and brings its heading into
  view. Keyboard: Tab from the top of a fresh load until a day tile has focus (its focus ring recorded), then Enter,
  with the same three checks. The open day is screenshotted (`-day.png`) and its text scanned for contrast too.
- **Contrast.** Every visible text run, its colour composited over the first opaque background behind it (the worst
  stop of a gradient), against 4.5:1 (3:1 for 24 px, or 18.66 px bold, and up), with the open day included.


**Baseline (today's page)**

| Page | Width | Seal bar | Refusal | Requests | CSP violations | Sideways overflow (px) | Height (px) | Day sections shown on load | Mouse opens a day | Keyboard opens a day | Text runs / under AA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| airline-week | 393 | verified | none | 0 | 0 | 0 | 10657 | 6 of 6 | yes | yes (14 Tabs) | 978 / 46 |
| airline-week | 1280 | verified | none | 0 | 0 | 0 | 6973 | 6 of 6 | yes | yes (14 Tabs) | 1004 / 46 |
| airline-week | 1440 | verified | none | 0 | 0 | 0 | 6949 | 6 of 6 | yes | yes (14 Tabs) | 1004 / 46 |
| airline-month | 393 | verified | none | 0 | 0 | 0 | 20370 | 28 of 28 | yes | yes (14 Tabs) | 1858 / 90 |
| airline-month | 1280 | verified | none | 0 | 0 | 0 | 14999 | 28 of 28 | yes | yes (14 Tabs) | 1974 / 90 |
| airline-month | 1440 | verified | none | 0 | 0 | 0 | 14975 | 28 of 28 | yes | yes (14 Tabs) | 1974 / 90 |
| eu-week | 393 | verified | none | 0 | 0 | 0 | 31005 | 6 of 6 | yes | yes (157 Tabs) | 2826 / 240 |
| eu-week | 1280 | verified | none | 0 | 0 | 0 | 19346 | 6 of 6 | yes | yes (157 Tabs) | 3062 / 448 |
| eu-week | 1440 | verified | none | 0 | 0 | 0 | 19322 | 6 of 6 | yes | yes (157 Tabs) | 3062 / 448 |
| eu-month | 393 | verified | none | 0 | 0 | 0 | 48382 | 28 of 28 | yes | yes (258 Tabs) | 5752 / 290 |
| eu-month | 1280 | verified | none | 0 | 0 | 0 | 31955 | 28 of 28 | yes | yes (258 Tabs) | 6894 / 1310 |
| eu-month | 1440 | verified | none | 0 | 0 | 0 | 31931 | 28 of 28 | yes | yes (258 Tabs) | 6894 / 1310 |

**Mockup, option A**

| Page | Width | Seal bar | Refusal | Requests | CSP violations | Sideways overflow (px) | Height (px) | Day sections shown on load | Mouse opens a day | Keyboard opens a day | Text runs / under AA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| airline-week | 393 | verified | none | 0 | 0 | 0 | 8131 | 0 of 6 | yes | yes (14 Tabs) | 790 / 0 |
| airline-week | 1280 | verified | none | 0 | 0 | 0 | 5031 | 0 of 6 | yes | yes (14 Tabs) | 816 / 0 |
| airline-week | 1440 | verified | none | 0 | 0 | 0 | 5031 | 0 of 6 | yes | yes (14 Tabs) | 816 / 0 |
| airline-month | 393 | verified | none | 0 | 0 | 0 | 8465 | 0 of 28 | yes | yes (14 Tabs) | 890 / 0 |
| airline-month | 1280 | verified | none | 0 | 0 | 0 | 5544 | 0 of 28 | yes | yes (14 Tabs) | 1006 / 0 |
| airline-month | 1440 | verified | none | 0 | 0 | 0 | 5544 | 0 of 28 | yes | yes (14 Tabs) | 1006 / 0 |
| eu-week | 393 | verified | none | 0 | 0 | 0 | 25800 | 0 of 6 | yes | yes (157 Tabs) | 2332 / 0 |
| eu-week | 1280 | verified | none | 0 | 0 | 0 | 17390 | 0 of 6 | yes | yes (157 Tabs) | 2568 / 0 |
| eu-week | 1440 | verified | none | 0 | 0 | 0 | 17390 | 0 of 6 | yes | yes (157 Tabs) | 2568 / 0 |
| eu-month | 393 | verified | none | 0 | 0 | 0 | 27759 | 0 of 28 | yes | yes (258 Tabs) | 3071 / 0 |
| eu-month | 1280 | verified | none | 0 | 0 | 0 | 19099 | 0 of 28 | yes | yes (258 Tabs) | 4213 / 0 |
| eu-month | 1440 | verified | none | 0 | 0 | 0 | 19099 | 0 of 28 | yes | yes (258 Tabs) | 4213 / 0 |

**Mockup, option B (moved)**

| Page | Width | Seal bar | Refusal | Requests | CSP violations | Sideways overflow (px) | Height (px) | Day sections shown on load | Mouse opens a day | Keyboard opens a day | Text runs / under AA |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| airline-week | 393 | verified | none | 0 | 0 | 0 | 8155 | 0 of 6 | yes | yes (14 Tabs) | 790 / 0 |
| airline-week | 1280 | verified | none | 0 | 0 | 0 | 5055 | 0 of 6 | yes | yes (14 Tabs) | 816 / 0 |
| airline-week | 1440 | verified | none | 0 | 0 | 0 | 5055 | 0 of 6 | yes | yes (14 Tabs) | 816 / 0 |
| airline-month | 393 | verified | none | 0 | 0 | 0 | 8489 | 0 of 28 | yes | yes (14 Tabs) | 890 / 0 |
| airline-month | 1280 | verified | none | 0 | 0 | 0 | 5568 | 0 of 28 | yes | yes (14 Tabs) | 1006 / 0 |
| airline-month | 1440 | verified | none | 0 | 0 | 0 | 5568 | 0 of 28 | yes | yes (14 Tabs) | 1006 / 0 |
| eu-week | 393 | verified | none | 0 | 0 | 0 | 25824 | 0 of 6 | yes | yes (157 Tabs) | 2332 / 0 |
| eu-week | 1280 | verified | none | 0 | 0 | 0 | 17414 | 0 of 6 | yes | yes (157 Tabs) | 2568 / 0 |
| eu-week | 1440 | verified | none | 0 | 0 | 0 | 17414 | 0 of 6 | yes | yes (157 Tabs) | 2568 / 0 |
| eu-month | 393 | verified | none | 0 | 0 | 0 | 27783 | 0 of 28 | yes | yes (258 Tabs) | 3071 / 0 |
| eu-month | 1280 | verified | none | 0 | 0 | 0 | 19123 | 0 of 28 | yes | yes (258 Tabs) | 4213 / 0 |
| eu-month | 1440 | verified | none | 0 | 0 | 0 | 19123 | 0 of 28 | yes | yes (258 Tabs) | 4213 / 0 |

### Block by block, baseline against mockup (option A)

For every block: its words and element tree (identical in every row), where it sits and how tall it is at 1280 px,
and the look the browser computed for the block and its first heading. Both widths' raw measurements are in
`report-visual-redesign/compare/<page>-{1280,393}.json`; at 393 the words and elements are identical too. A day section
reads `0, 0` in the mockup because it is closed until a tile opens it (tester P2 3); opened, it is the
`-day.png` screenshot. Font names are as the page asks: `ci/visual/fonts.conf` draws every one in Liberation.

**airline-week** (words and element tree of `#app` and the notice identical to the baseline at 1280 and 393: True; page height 6973 → 5031 px at 1280, 10657 → 8131 px at 393)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 218 → 55, 245 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 700 normal #1f2733 |
| title | yes | 234, 24 → 328, 33 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 26px 700 normal #232f42 |
| aggregate strip | yes | 258, 304 → 374, 307 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 574, 268 → 698, 161 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 859, 56 → 875, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 931, 52 → 915, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 988, 39 → 975, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1027, 42 → 1018, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1085, 20 → 1073, 19 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| outcomes card: case tiles | yes | 1161, 84 → 1134, 89 | bg none, border none, radius 0px, shadow none; head Georgia 32px 700 normal #2e7d5b | bg none, border none, radius 0px, shadow none; head system-ui 32px 700 normal #2e7d5b |
| outcomes card: title | yes | 1273, 42 → 1250, 40 | bg none, border none, radius 0px, shadow none; head Georgia 28px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 26px 700 normal #232f42 |
| outcomes card: what was checked | yes | 1339, 240 → 1318, 212 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| outcomes card: result lines | yes | 1627, 317 → 1559, 314 | bg none, border none, radius 0px, shadow none; head -apple-system 14.5px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 |
| outcomes card: footnotes | yes | 1966, 222 → 1897, 177 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border 1px #e4e1da, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| calendar card | yes | 2245, 2457 → 2118, 460 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 17px 700 normal #232f42 |
| calendar grid | yes | 2392, 184 → 2240, 199 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 6 → 0 of 6) | 2689, 1910 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e4e1da, radius 10px, shadow none; head system-ui 15px 700 normal #232f42 |
| rules / tests table | yes | 4718, 1142 → 2594, 1272 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| human spot checks | yes | 5876, 185 → 3882, 186 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| trust card | yes | 6077, 293 → 4084, 317 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 19px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| how this page was checked | yes | 6386, 59 → 4417, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 12px, shadow yes; head system-ui 14px 700 normal #6b7482 |
| producer's note | yes | 6461, 271 → 4493, 253 | bg #fbefd9, border 1px #e8a33d, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 | bg #fffaf0, border 1px #f0dcb4, radius 12px, shadow none; head system-ui 17px 700 normal #232f42 |
| proofs | yes | 6748, 54 → 4762, 55 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 6818, 84 → 4833, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 6918, 55 → 4931, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**airline-month** (words and element tree of `#app` and the notice identical to the baseline at 1280 and 393: True; page height 14999 → 5544 px at 1280, 20370 → 8465 px at 393)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 218 → 55, 245 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 700 normal #1f2733 |
| title | yes | 234, 24 → 328, 33 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 26px 700 normal #232f42 |
| aggregate strip | yes | 258, 304 → 374, 307 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 574, 268 → 698, 161 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 859, 56 → 875, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 931, 52 → 915, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 988, 39 → 975, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1027, 42 → 1018, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1085, 20 → 1073, 19 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| outcomes card: case tiles | yes | 1161, 84 → 1134, 89 | bg none, border none, radius 0px, shadow none; head Georgia 32px 700 normal #2e7d5b | bg none, border none, radius 0px, shadow none; head system-ui 32px 700 normal #2e7d5b |
| outcomes card: title | yes | 1273, 42 → 1250, 40 | bg none, border none, radius 0px, shadow none; head Georgia 28px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 26px 700 normal #232f42 |
| outcomes card: what was checked | yes | 1339, 240 → 1318, 212 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| outcomes card: result lines | yes | 1627, 317 → 1559, 314 | bg none, border none, radius 0px, shadow none; head -apple-system 14.5px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 |
| outcomes card: footnotes | yes | 1966, 222 → 1897, 177 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border 1px #e4e1da, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| calendar card | yes | 2245, 10483 → 2118, 973 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 17px 700 normal #232f42 |
| calendar grid | yes | 2392, 650 → 2240, 712 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 28 → 0 of 28) | 3155, 9118 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e4e1da, radius 10px, shadow none; head system-ui 15px 700 normal #232f42 |
| rules / tests table | yes | 12744, 1142 → 3107, 1272 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| human spot checks | yes | 13902, 185 → 4395, 186 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| trust card | yes | 14103, 293 → 4598, 317 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 19px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| how this page was checked | yes | 14412, 59 → 4931, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 12px, shadow yes; head system-ui 14px 700 normal #6b7482 |
| producer's note | yes | 14487, 271 → 5006, 253 | bg #fbefd9, border 1px #e8a33d, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 | bg #fffaf0, border 1px #f0dcb4, radius 12px, shadow none; head system-ui 17px 700 normal #232f42 |
| proofs | yes | 14774, 54 → 5275, 55 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 14844, 84 → 5346, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 14944, 55 → 5444, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**eu-week** (words and element tree of `#app` and the notice identical to the baseline at 1280 and 393: True; page height 19346 → 17390 px at 1280, 31005 → 25800 px at 393)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 242 → 55, 267 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 700 normal #1f2733 |
| title | yes | 258, 24 → 350, 33 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 26px 700 normal #232f42 |
| aggregate strip | yes | 282, 348 → 396, 348 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 642, 244 → 760, 198 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 902, 56 → 974, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 974, 52 → 999, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 1031, 39 → 1058, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1070, 42 → 1101, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1128, 137 → 1157, 136 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| EU header card | yes | 1304, 279 → 1328, 253 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 30px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 26px 700 normal #232f42 |
| EU two reports | yes | 1599, 328 → 1597, 325 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 16px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 700 normal #232f42 |
| EU four tiles | yes | 1943, 90 → 1938, 126 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| EU obligation cards | yes | 2057, 3730 → 2105, 3987 | bg none, border none, radius 0px, shadow none; head Georgia 21px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #232f42 |
| EU judge checked by people | yes | 14158, 215 → 15008, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| calendar card | yes | 14389, 4323 → 15229, 1451 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 17px 700 normal #232f42 |
| calendar grid | yes | 14536, 262 → 15351, 326 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 6 → 0 of 6) | 14911, 2821 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e4e1da, radius 10px, shadow none; head system-ui 15px 700 normal #232f42 |
| rules / tests table | yes | 5803, 7160 → 6108, 7738 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| findings | yes | 12979, 980 → 13862, 997 | bg #fffbf2, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| human spot checks | yes | 14158, 215 → 15008, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| trust card | yes | 18744, 287 → 16712, 317 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| how this page was checked | yes | 19047, 59 → 17045, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 12px, shadow yes; head system-ui 14px 700 normal #6b7482 |
| proofs | yes | 19122, 53 → 17121, 55 | bg #ffffff, border none, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 19191, 84 → 17192, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 19291, 55 → 17290, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**eu-month** (words and element tree of `#app` and the notice identical to the baseline at 1280 and 393: True; page height 31955 → 19099 px at 1280, 48382 → 27759 px at 393)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 242 → 55, 267 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 700 normal #1f2733 |
| title | yes | 258, 24 → 350, 33 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 26px 700 normal #232f42 |
| aggregate strip | yes | 282, 348 → 396, 348 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 642, 268 → 760, 236 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 926, 56 → 1011, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 998, 52 → 1036, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 1056, 39 → 1096, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1095, 42 → 1138, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1152, 137 → 1194, 136 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| EU header card | yes | 1329, 279 → 1366, 253 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 30px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 26px 700 normal #232f42 |
| EU two reports | yes | 1623, 328 → 1635, 325 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 16px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 700 normal #232f42 |
| EU four tiles | yes | 1968, 90 → 1976, 126 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| EU obligation cards | yes | 2081, 3854 → 2142, 4119 | bg none, border none, radius 0px, shadow none; head Georgia 21px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #232f42 |
| EU judge checked by people | yes | 14920, 215 → 15673, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| calendar card | yes | 15151, 16170 → 15894, 2496 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 17px 700 normal #232f42 |
| calendar grid | yes | 15297, 1040 → 16016, 1371 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 28 → 0 of 28) | 16451, 13538 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e4e1da, radius 10px, shadow none; head system-ui 15px 700 normal #232f42 |
| rules / tests table | yes | 5951, 7679 → 6277, 8137 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| findings | yes | 13646, 1075 → 14430, 1093 | bg #fffbf2, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| human spot checks | yes | 14920, 215 → 15673, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| trust card | yes | 31353, 287 → 18421, 317 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 20px 700 normal #232f42 |
| how this page was checked | yes | 31656, 59 → 18754, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 12px, shadow yes; head system-ui 14px 700 normal #6b7482 |
| proofs | yes | 31731, 53 → 18830, 55 | bg #ffffff, border none, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e4e1da, radius 12px, shadow yes; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 31800, 84 → 18901, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 31900, 55 → 18999, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

<!-- END GENERATED CHECKS -->

## 6. The two structural findings: option A and option B (Ethan decides)

The tester's P1 1 (the case-set notice, an eight-line paragraph across the full width above everything) and P1 2 (the
core's older stack, about 1,300 px at 1280 px wide, before the report's own card) change what comes first on the page,
which is structure. The coordinator is asking Ethan whether the redesign may move or fold them; this note does not
decide it and draws both.

- **Option A, kept in place** (`build-mockups.py`; `png/<page>-mockup-*`). The notice moves into the column as a card and the older stack
  is restyled, both where they are today. The title starts lower than in the target.
- **Option B, moved** (`--variant moved`; `png/<page>-moved-*`). Under the title the report's own card comes first (the case tiles,
  title, what was checked and the result lines for the airline pages; the EU header card, two reports, tiles and
  obligation cards); the core's older stack follows, unchanged in content and order; the case-set notice moves after
  the report. The mockup draws it with CSS `order` only; the frame guard still accepts the page (checked, section 5),
  because the core's parts keep their own order and only move down. Step 2 would move the elements themselves, and
  the presentation contract's 9.1 (the core's strip and counts above the module's tiles, `contract-report-layout.md`)
  would need its rule changed with it: that is Steven's to rule if Ethan chooses B.
- **Folding instead of moving** (either option): the notice could show its lead sentence with the rest behind a
  disclosure, and the older stack's tiles could be dropped where the report's tiles state the same counts (the
  tester's "counts repeat" note; Sherlock2 allows the headline and the first tile to both state the counts, a third
  statement not). Folding needs elements CSS cannot add, so it is described here, not drawn.

## 7. For Sherlock2: labels and marks the layout adds

- "Week" (the calendar's eighth column head; "Wk" under 760 px) and "Person's check" with "not stated" (each week's
  cell; "not stated" alone under 760 px). The EU page already says the weekly human check "not stated" (#943); the
  mockup draws these words from CSS only to show the column; step 2 takes them from the wording pack.
- The producer mark: roman text with a 2 px violet left rule instead of italics. The legend's "producer" chip is
  unchanged.
- No other word changes. A "Day by day" heading over the calendar (tester P3 12) would be a new label; not drawn,
  listed as optional.
- Should the single-Result report and the generic contract report take the same look later? This note keeps them
  unchanged.

## 8. Tester findings not covered by a look change

These are wording, data or behaviour, outside this step (#963: wording only where the layout needs a label). Each is
for the coordinator to route:

- P2 5, the same 50 case books with different seal lines (airline "Sealed 2025-11-01 – 2025-11-30", EU "Sealed
  2026-12-04").
- P2 6, the EU strip's 950 evaluations beside 1,800 sealed requirement evaluations, unexplained.
- P2 7, the EU strip's out-of-scope note printed twice.
- P2 8, the EU reader text items (pack dashes, a recomputed row described as judged, "TIER DIFFERS ACROSS REPORTS",
  "Rule not stated", the sample owner placeholder).
- P3 10's raw `not_met` and `not_evaluable` in the day sections, P3 11 (the week's title without its period), P3 12's
  "No cases" against the RUNBOOK's "Not run".
- Known open: #940 (the unstated conversation note, lane cv-940-withheld-reasons) and #944 (`deal.sep.comma`, lane
  cv-944-duplicate-wording-key).

## 9. Not changed, and limits

- Light only: the report pages declare no colour scheme today and stay light; the tokens get dark values when the
  pages declare one.
- Print: shadows off, the page white, every day section printed open.
- The screenshots use Liberation faces (section 1); a hand look on a Mac is step 2's.
- Steven's EU design is not side by side here: it is private (ops company-oss u697). The outcomes target is
  (section 5).
