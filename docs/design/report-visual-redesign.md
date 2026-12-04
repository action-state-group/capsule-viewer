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
  company-oss u697 and u698; read as input only); no web fonts or fetched assets (the brief's kept line for #963); no compliance verdict and
  no percentage (ops company-oss u687).
- **The asg-tester's hand look** of the four pages, 2026-12-04, NOT PASS: #963 comment 7405881234
  (https://github.com/action-state-group/capsule-viewer/issues/963#issuecomment-7405881234). Its look findings
  (P2 3 to 9, P3 10 to 14) are design input here; its two structural findings (P1 1 and P1 2) are drawn both ways;
  Ethan chose option B, which this note proposes (section 6).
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

How they are made (`report-visual-redesign/build-mockups.py`): the baseline page gets a "Design mockup" label as the first element of `<body>`, the stylesheet `report-redesign.css` (plus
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

The redesign follows the design target's look in full (Ethan, 2026-12-04, "补上看看", relayed by the coordinator:
the outcomes target, `docs/design-targets/outcomes-report-sample.html`, the current design under ops company-oss u691
and u697). It keeps the target's palette, bands, type and cards, and changes what made the pages look dated: raw
browser controls, default blue underlined links, boxes inside boxes, ten different greys, and every day of the month
printed open.

- **Title band.** A full-width navy band (`#232F42`) holds the page title in 34 px Georgia, white (27 px on a phone),
  with a 13 px uppercase label above it in the band's light grey (`#C9CED6`), as the target's header has. The label
  is new words, "Case-set report" (section 7). The target's band also holds its sample pill; on a mock-judge page
  the matching mark is the core's mock-judge line, which stays first in the core strip, at the top of the cream band
  directly under the title band. The mockup cannot paint it inside the title band: the runtime's frame check refuses
  a page that paints any part of the core strip elsewhere (a build that tried it fell back on every page). Drawing it
  in the band is a core change and a 9.1 change, asked in section 7.
- **Headline band.** A full-width cream band (`#F6F2EA`) behind the core's opening: the strip of counts as a white
  card, the check counts and not-met chips, and the headline sentence in 26 px Georgia, navy (21 px on a phone), its
  numbers coloured by what they count (met or resolved green, missed red, undecided brown), as the target colours
  its headline's numbers. The words are the runtime's; only their colour is new.
- **Type.** Georgia (`Georgia, "Iowan Old Style", Cambria, serif`) for the title, every heading, the calendar's title
  and the headline sentence, as the target and today's pages have it; the system sans stack (`system-ui,
  -apple-system, "Segoe UI", Roboto, ...`) for everything else, counts included (30 px bold tabular figures, as the
  target's tiles). No web font: both stacks are fonts the reader's system has. A small scale for the sans text: 15 px
  body (1.55 line height), 13.5 and 12.5 px secondary text, 11.5 px uppercase labels with 0.06 em tracking.
- **Page.** A white page, as the target's, with every block a white card (14 px radius, 1 px `#E3DED3` border, no
  shadow), 16 px apart, on the #942 column (1080 px, one left edge). Inside a card 28 px of padding (18 px on a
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
  mark as a 2 px rule in `--rpt-accent-ink` (the producer's note's brown, not the judged violet) at its left edge
  instead of italics. This changes how the legend's "producer" mark looks
  (section 7).
- **Cards of the EU page.** Header card with pins as bordered chips; the two-report framing with the recomputed box in
  blue and the judged box in violet; four tiles with sans counts; obligation cards with a monospace article badge,
  the method box dashed, each test row its own bordered row with a left edge in its method's colour, "Drill into
  the sealed sessions" as a pill button.
- **Unchanged on purpose.** The grey square mark of the core keeps its shape (whether it stays is open with Steven,
  #942 thread); only its grey, under 4.5:1, becomes the muted text colour. The seal bar's and the
  witness line's layout (the core's frame); every word, element and order (checked, section 5).

## 3. Tokens

Step 2 adds a `report` group to `tokens/tokens.json`. `scripts/gen-tokens.py` writes it as one generated constant
(`REPORT_TOKENS_CSS` in a new `ts/src/report-tokens.generated.ts`) that declares the `--rpt-*` properties on the
case-set scope, and the report stylesheets read only those. The values, exactly as the mockups use them
(`report-redesign.css`, first block):

| Token | Value | Use |
| --- | --- | --- |
| `--rpt-page` | `#ffffff` | the page behind the cards |
| `--rpt-cream` | `#f6f2ea` | the headline band |
| `--rpt-band-ink` | `#c9ced6` | the title band's label |
| `--rpt-surface` | `#ffffff` | cards, tiles |
| `--rpt-sunken` | `#f8f7f4` | panels inside a card (an open day, the method box, chips) |
| `--rpt-line`, `--rpt-line-strong` | `#e3ded3`, `#cfcac0` | card borders; table head rules |
| `--rpt-ink`, `--rpt-ink-2`, `--rpt-muted` | `#1f2733`, `#3f4856`, `#5f6877` | text, secondary text, labels |
| `--rpt-brand` | `#232f42` | headings, the article badge |
| `--rpt-accent`, `--rpt-accent-bg`, `--rpt-accent-ink` | `#e8a33d`, `#fdf4e3`, `#855408` | gold edges (never text); the mock mark; the producer's note, and its ink the rule beside the producer's words |
| `--rpt-link` | `#24548a` | links, toggles, the focus ring |
| `--rpt-ok`, `--rpt-ok-bg` | `#2a7453`, `#e8f3ed` | met |
| `--rpt-bad`, `--rpt-bad-bg` | `#b0412b`, `#fbece8` | not met |
| `--rpt-open`, `--rpt-open-bg` | `#6b5a2e`, `#f6f1e4` | could not decide, reported but not checked |
| `--rpt-person`, `--rpt-person-bg` | `#5b4ba0`, `#efecf8` | judged, a person's check |
| `--rpt-recomputed`, `--rpt-recomputed-bg` | `#2b5a85`, `#e8eff6` | recomputed |
| `--rpt-core` | `#1f5c99` | the core's own words (legend mark, unchanged) |
| `--rpt-font`, `--rpt-mono` | the kit's system stacks | all text but headings; digests |
| `--rpt-font-head` | `Georgia, "Iowan Old Style", Cambria, serif` | the title, headings, the headline sentence |
| `--rpt-fs-2xs` ... `--rpt-fs-num` | 11.5, 12.5, 13.5, 15, 17, 20, 26, 30 px | the type scale |
| `--rpt-lh` | 1.55 | body line height |
| `--rpt-radius-card`, `--rpt-radius-tile`, `--rpt-radius-chip` | 14 px, 10 px, 999px | cards, tiles, chips |
| `--rpt-shadow` | none | cards (the target draws none) |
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
| `kit` / `kit-dark` → `kit.css`, `kit-dark.css`, `tokens.py` | the receipt modules (`go/receipt`), and the Python module slots that inline `static/kit.css`: the receipt slot (`src/capsule_viewer/receipt_slot/__init__.py`), Adjudications (`src/capsule_viewer/adjudications/module_slot.py`) and the standard History card (`src/capsule_viewer/standard_history/module_slot.py`) | untouched |
| `kit` → `history-view-tokens.generated.ts` | the History page | untouched |
| none (literal colours in `studio-view.ts`) | the studio home | untouched |

The case-set scope is the case-set notice itself: every rule is written under
`body:has(> .aac-banner[data-case-set])`. The notice is not the viewer's: evidencebook adds it after the viewer's
emitter returns the page (`markCaseSet`, called from `report/report.go` after `emitter.BuildOfflineHTML`, at
evidencebook c4de0c80), so the emitter cannot set a class on the same condition, and the runtime's own test
(`isCaseSet`, `ts/src/case-day.ts`) runs after the frame guard's first look. The notice is in the page from the first
byte, so a selector on it gives the frame guard the same look before and after the module renders; the mockups use
exactly this selector, and `build-mockups.py` adds no class. A page the runtime draws as a case set that carries no
notice (a case-set page built by another tool than evidencebook) keeps today's look; whether it should change too is
a question for step 2 (section 7). The single-Result report and the generic contract report, which share the #942
layout, keep today's look in step 2 on purpose: their bundles and goldens are other pages, and moving them is a
separate change if Steven wants one look everywhere (section 7).

## 4. Per component, for step 2

Each line is a change to the named stylesheet, read from `report-redesign.css` (the mockup), with its literal colours
replaced by `--rpt-*` tokens.

| Component | File | Change |
| --- | --- | --- |
| Case-set notice | shell (`emitter-shell.html`, Go `shell.html`) | in the column, white card, green left edge, lead sentence 15 px bold, the rest 13.5 px secondary |
| Title | `report-view-render.ts` header rule (shell) | full-width navy band; 13 px uppercase label (a new wording-pack string); 34 px Georgia title in white (27 px on a phone) |
| Aggregate strip, check counts, not-met rows, core identity | `core-strip.ts` | white card; tiles with a 3 px status top edge and 30 px sans counts; not-met rows as red chips; identity 11.5 px |
| Core opening (L0) and headline sentence | `report-front-styles.ts`, `core-strip.ts` | full-width cream band behind L0; headline 26 px Georgia navy (21 px on a phone), its counted numbers green, red or brown |
| Seal bar, witness line | shell | 14 px radius, no shadow; verified text `--rpt-ok` (AA) |
| Outcomes card (case tiles, title, what was checked, result lines, footnotes) | `outcome-report-styles.ts`, `case-tiles.ts` | Georgia headings; labels 11.5 px uppercase; meta rows ruled; footnotes 12.5 px |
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
the baseline pages and on the mockups as committed (option A) and with option B. To run them again, put the pages in
`<dir>/pages/{baseline,mockup,moved}/`, `report-visual-redesign/*.mjs` in `<dir>/shoot/` and `ci/visual/fonts.conf` in
`<dir>/`, then run `node shoot.mjs /w/pages/mockup /w/shots/mockup airline-week airline-month eu-week eu-month` (and
the same for `baseline` and `moved`, then `compare.mjs BASE MOCK OUT WIDTH`) in `$VISUAL_IMAGE` from `ci/visual/env`,
with `<dir>` mounted at `/w` and `FONTCONFIG_FILE=/w/fonts.conf`. The raw results are `checks/*.json` (each failure
count in full, with up to 20 failures listed per page and width) and `compare/*.json`.

- **Opens offline.** Each page is loaded twice, each time in a fresh browser context that is offline and has no
  fragment: once for the screenshot and the mouse check, once for the keyboard check. Over both loads no request was
  made for anything but the page's own file (another local file would count), no CSP violation was reported, no
  console error was logged, the seal bar reached "verified" (the bundle's own check ran), no presentation-failed
  refusal appeared and the report root was drawn.
- **One calendar, mouse and keyboard.** Each page has one calendar. Mouse: a click on the lower part of the first
  linked day tile (not its number) sets the day's fragment, shows that day's section and brings its heading into
  view. Keyboard: the second load is checked like the first (verified, the report root drawn, no refusal, one calendar),
  then Tab from its top until a day tile has focus, checking that the tile shows a
  focus outline, then Enter, with the same three checks. The open day is screenshotted (`-day.png`), then every fold
  in it is opened ("Show evidence" and the record lists) and the page is checked again for sideways overflow and
  contrast.
- **Contrast.** Every visible text run, and every `::before` and `::after` with text content (the toggle glyphs, the
  core's square mark, the mockup's Week column), has its colour composited over the first opaque background behind
  it (the worst stop of a gradient) and is measured against 4.5:1 (3:1 for 24 px, or 18.66 px bold, and up). The
  open day with all its folds open is included. Each segment of a day tile's bar, the only judgment breakdown a phone
  shows (the judged line is hidden under 600 px), is measured as a graphic against its tile at 3:1 (WCAG 1.4.11).

In short: every page, in both options and at every width, opened offline and verified, with no request, CSP
violation, console error, refusal or sideways overflow, and mouse and keyboard each opened a day from the one
calendar. No text run measured under AA and no bar segment under 3:1 in option A or option B. Today's pages have 52 to 1,318 text runs under AA per page and width,
more than half of them (2,486 of 4,538) in the slate grey #6b7482, and 18 undecided bar segments at 1.71 to 1.75:1.

**Baseline (today's page)**

| Page | Width | Seal bar | Refusal | Requests | CSP violations | Sideways overflow, page / open day (px) | Height (px) | Day sections shown on load | Mouse opens a day | Keyboard opens a day | Text runs / under AA | Bar segments / under 3:1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| airline-week | 393 | verified | none | 0 | 0 | 0 / 0 | 10657 | 6 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1022 / 52 | 6 / 1 |
| airline-week | 1280 | verified | none | 0 | 0 | 0 / 0 | 6973 | 6 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1048 / 52 | 6 / 1 |
| airline-week | 1440 | verified | none | 0 | 0 | 0 / 0 | 6949 | 6 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1048 / 52 | 6 / 1 |
| airline-month | 393 | verified | none | 0 | 0 | 0 / 0 | 20370 | 28 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1904 / 96 | 29 / 2 |
| airline-month | 1280 | verified | none | 0 | 0 | 0 / 0 | 14999 | 28 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 2020 / 96 | 29 / 2 |
| airline-month | 1440 | verified | none | 0 | 0 | 0 / 0 | 14975 | 28 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 2020 / 96 | 29 / 2 |
| eu-week | 393 | verified | none | 0 | 0 | 0 / 0 | 31005 | 6 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2930 / 248 | 6 / 1 |
| eu-week | 1280 | verified | none | 0 | 0 | 0 / 0 | 19346 | 6 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 3166 / 456 | 6 / 1 |
| eu-week | 1440 | verified | none | 0 | 0 | 0 / 0 | 19322 | 6 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 3166 / 456 | 6 / 1 |
| eu-month | 393 | verified | none | 0 | 0 | 0 / 0 | 48382 | 28 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 5858 / 298 | 29 / 2 |
| eu-month | 1280 | verified | none | 0 | 0 | 0 / 0 | 31955 | 28 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 7000 / 1318 | 29 / 2 |
| eu-month | 1440 | verified | none | 0 | 0 | 0 / 0 | 31931 | 28 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 7000 / 1318 | 29 / 2 |

**Mockup, option A**

| Page | Width | Seal bar | Refusal | Requests | CSP violations | Sideways overflow, page / open day (px) | Height (px) | Day sections shown on load | Mouse opens a day | Keyboard opens a day | Text runs / under AA | Bar segments / under 3:1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| airline-week | 393 | verified | none | 0 | 0 | 0 / 0 | 8245 | 0 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 840 / 0 | 6 / 0 |
| airline-week | 1280 | verified | none | 0 | 0 | 0 / 0 | 5159 | 0 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 866 / 0 | 6 / 0 |
| airline-week | 1440 | verified | none | 0 | 0 | 0 / 0 | 5159 | 0 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 866 / 0 | 6 / 0 |
| airline-month | 393 | verified | none | 0 | 0 | 0 / 0 | 8545 | 0 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 950 / 0 | 29 / 0 |
| airline-month | 1280 | verified | none | 0 | 0 | 0 / 0 | 5672 | 0 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1066 / 0 | 29 / 0 |
| airline-month | 1440 | verified | none | 0 | 0 | 0 / 0 | 5672 | 0 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1066 / 0 | 29 / 0 |
| eu-week | 393 | verified | none | 0 | 0 | 0 / 0 | 25820 | 0 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2442 / 0 | 6 / 0 |
| eu-week | 1280 | verified | none | 0 | 0 | 0 / 0 | 17564 | 0 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2678 / 0 | 6 / 0 |
| eu-week | 1440 | verified | none | 0 | 0 | 0 / 0 | 17564 | 0 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2678 / 0 | 6 / 0 |
| eu-month | 393 | verified | none | 0 | 0 | 0 / 0 | 27779 | 0 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 3191 / 0 | 29 / 0 |
| eu-month | 1280 | verified | none | 0 | 0 | 0 / 0 | 19273 | 0 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 4333 / 0 | 29 / 0 |
| eu-month | 1440 | verified | none | 0 | 0 | 0 / 0 | 19273 | 0 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 4333 / 0 | 29 / 0 |

**Mockup, option B (moved)**

| Page | Width | Seal bar | Refusal | Requests | CSP violations | Sideways overflow, page / open day (px) | Height (px) | Day sections shown on load | Mouse opens a day | Keyboard opens a day | Text runs / under AA | Bar segments / under 3:1 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| airline-week | 393 | verified | none | 0 | 0 | 0 / 0 | 8273 | 0 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 840 / 0 | 6 / 0 |
| airline-week | 1280 | verified | none | 0 | 0 | 0 / 0 | 5187 | 0 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 866 / 0 | 6 / 0 |
| airline-week | 1440 | verified | none | 0 | 0 | 0 / 0 | 5187 | 0 of 6 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 866 / 0 | 6 / 0 |
| airline-month | 393 | verified | none | 0 | 0 | 0 / 0 | 8573 | 0 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 950 / 0 | 29 / 0 |
| airline-month | 1280 | verified | none | 0 | 0 | 0 / 0 | 5700 | 0 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1066 / 0 | 29 / 0 |
| airline-month | 1440 | verified | none | 0 | 0 | 0 / 0 | 5700 | 0 of 28 | yes | yes (14 Tabs, ring shown; second load verified, root, no refusal) | 1066 / 0 | 29 / 0 |
| eu-week | 393 | verified | none | 0 | 0 | 0 / 0 | 25848 | 0 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2442 / 0 | 6 / 0 |
| eu-week | 1280 | verified | none | 0 | 0 | 0 / 0 | 17592 | 0 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2678 / 0 | 6 / 0 |
| eu-week | 1440 | verified | none | 0 | 0 | 0 / 0 | 17592 | 0 of 6 | yes | yes (157 Tabs, ring shown; second load verified, root, no refusal) | 2678 / 0 | 6 / 0 |
| eu-month | 393 | verified | none | 0 | 0 | 0 / 0 | 27807 | 0 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 3191 / 0 | 29 / 0 |
| eu-month | 1280 | verified | none | 0 | 0 | 0 / 0 | 19301 | 0 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 4333 / 0 | 29 / 0 |
| eu-month | 1440 | verified | none | 0 | 0 | 0 / 0 | 19301 | 0 of 28 | yes | yes (258 Tabs, ring shown; second load verified, root, no refusal) | 4333 / 0 | 29 / 0 |

### Block by block, baseline against mockup

For every block the tables give whether its words and element tree are the same (a nested signature: each element,
its attributes and its children), where it sits and how tall it is at 1280 px, and the look the browser computed for
the block and its first heading. The same measurements at 393 and 1440 px are in `compare/*.json`, and the words and
elements are identical at every width. A day section reads `0, 0` in the mockups because it is closed until a tile
opens it (tester P2 3); opened, it is the `-day.png` screenshot. Font names are as the page asks: `ci/visual/fonts.conf`
draws every one in Liberation.

#### Option A

**airline-week** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 10657 → 8245 px at 393, 6973 → 5159 px at 1280, 6949 → 5159 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 218 → 55, 245 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 234, 24 → 300, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 258, 304 → 457, 307 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 574, 268 → 780, 161 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 859, 56 → 957, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 931, 52 → 1044, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 988, 39 → 1103, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1027, 42 → 1146, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1085, 20 → 1202, 19 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| outcomes card: case tiles | yes | 1161, 84 → 1262, 89 | bg none, border none, radius 0px, shadow none; head Georgia 32px 700 normal #2e7d5b | bg none, border none, radius 0px, shadow none; head system-ui 32px 700 normal #2e7d5b |
| outcomes card: title | yes | 1273, 42 → 1379, 40 | bg none, border none, radius 0px, shadow none; head Georgia 28px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 26px 700 normal #232f42 |
| outcomes card: what was checked | yes | 1339, 240 → 1447, 212 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| outcomes card: result lines | yes | 1627, 317 → 1687, 314 | bg none, border none, radius 0px, shadow none; head -apple-system 14.5px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 |
| outcomes card: footnotes | yes | 1966, 222 → 2025, 177 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| calendar card | yes | 2245, 2457 → 2247, 460 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 2392, 184 → 2369, 199 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 6 → 0 of 6) | 2689, 1910 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 4718, 1142 → 2722, 1272 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 5876, 185 → 4011, 186 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 6077, 293 → 4213, 317 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 19px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 6386, 59 → 4546, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| producer's note | yes | 6461, 271 → 4622, 253 | bg #fbefd9, border 1px #e8a33d, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 | bg #fffaf0, border 1px #f0dcb4, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| proofs | yes | 6748, 54 → 4891, 55 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 6818, 84 → 4961, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 6918, 55 → 5059, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**airline-month** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 20370 → 8545 px at 393, 14999 → 5672 px at 1280, 14975 → 5672 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 218 → 55, 245 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 234, 24 → 300, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 258, 304 → 457, 307 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 574, 268 → 780, 161 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 859, 56 → 957, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 931, 52 → 1044, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 988, 39 → 1103, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1027, 42 → 1146, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1085, 20 → 1202, 19 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| outcomes card: case tiles | yes | 1161, 84 → 1262, 89 | bg none, border none, radius 0px, shadow none; head Georgia 32px 700 normal #2e7d5b | bg none, border none, radius 0px, shadow none; head system-ui 32px 700 normal #2e7d5b |
| outcomes card: title | yes | 1273, 42 → 1379, 40 | bg none, border none, radius 0px, shadow none; head Georgia 28px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 26px 700 normal #232f42 |
| outcomes card: what was checked | yes | 1339, 240 → 1447, 212 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| outcomes card: result lines | yes | 1627, 317 → 1687, 314 | bg none, border none, radius 0px, shadow none; head -apple-system 14.5px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 |
| outcomes card: footnotes | yes | 1966, 222 → 2025, 177 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| calendar card | yes | 2245, 10483 → 2247, 973 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 2392, 650 → 2369, 712 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 28 → 0 of 28) | 3155, 9118 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 12744, 1142 → 3236, 1272 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 13902, 185 → 4524, 186 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 14103, 293 → 4726, 317 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 19px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 14412, 59 → 5059, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| producer's note | yes | 14487, 271 → 5135, 253 | bg #fbefd9, border 1px #e8a33d, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 | bg #fffaf0, border 1px #f0dcb4, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| proofs | yes | 14774, 54 → 5404, 55 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 14844, 84 → 5475, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 14944, 55 → 5573, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**eu-week** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 31005 → 25820 px at 393, 19346 → 17564 px at 1280, 19322 → 17564 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 242 → 55, 267 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 258, 24 → 322, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 282, 348 → 478, 348 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 642, 244 → 842, 198 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 902, 56 → 1057, 70 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 974, 52 → 1173, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 1031, 39 → 1232, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1070, 42 → 1275, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1128, 137 → 1331, 136 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| EU header card | yes | 1304, 279 → 1502, 253 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 30px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 26px 700 normal #232f42 |
| EU two reports | yes | 1599, 328 → 1771, 325 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 16px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #232f42 |
| EU four tiles | yes | 1943, 90 → 2112, 126 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| EU obligation cards | yes | 2057, 3730 → 2279, 3987 | bg none, border none, radius 0px, shadow none; head Georgia 21px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 20px 700 normal #232f42 |
| EU judge checked by people | yes | 14158, 215 → 15182, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| calendar card | yes | 14389, 4323 → 15403, 1451 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 14536, 262 → 15525, 326 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 6 → 0 of 6) | 14911, 2821 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 5803, 7160 → 6282, 7738 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| findings | yes | 12979, 980 → 14036, 997 | bg #fffbf2, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 14158, 215 → 15182, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 18744, 287 → 16886, 317 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 19047, 59 → 17219, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| proofs | yes | 19122, 53 → 17295, 55 | bg #ffffff, border none, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 19191, 84 → 17366, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 19291, 55 → 17464, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**eu-month** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 48382 → 27779 px at 393, 31955 → 19273 px at 1280, 31931 → 19273 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 242 → 55, 267 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 258, 24 → 322, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 282, 348 → 478, 348 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 642, 268 → 842, 236 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 926, 56 → 1094, 70 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 998, 52 → 1210, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 1056, 39 → 1270, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1095, 42 → 1312, 40 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1152, 137 → 1368, 136 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| EU header card | yes | 1329, 279 → 1540, 253 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 30px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 26px 700 normal #232f42 |
| EU two reports | yes | 1623, 328 → 1809, 325 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 16px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #232f42 |
| EU four tiles | yes | 1968, 90 → 2150, 126 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| EU obligation cards | yes | 2081, 3854 → 2316, 4119 | bg none, border none, radius 0px, shadow none; head Georgia 21px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 20px 700 normal #232f42 |
| EU judge checked by people | yes | 14920, 215 → 15847, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| calendar card | yes | 15151, 16170 → 16068, 2496 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 15297, 1040 → 16190, 1371 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 28 → 0 of 28) | 16451, 13538 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 5951, 7679 → 6451, 8137 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| findings | yes | 13646, 1075 → 14604, 1093 | bg #fffbf2, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 14920, 215 → 15847, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 31353, 287 → 18595, 317 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 31656, 59 → 18928, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| proofs | yes | 31731, 53 → 19004, 55 | bg #ffffff, border none, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 31800, 84 → 19075, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 31900, 55 → 19173, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

#### Option B (moved)

The tops differ from option A because the blocks are reordered (section 6).

**airline-week** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 10657 → 8273 px at 393, 6973 → 5187 px at 1280, 6949 → 5187 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 218 → 4910, 245 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 234, 24 → 39, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 258, 304 → 1249, 307 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 574, 268 → 1572, 161 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 859, 56 → 1749, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 931, 52 → 1836, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 988, 39 → 1895, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1027, 42 → 1938, 44 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1085, 20 → 170, 19 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| outcomes card: case tiles | yes | 1161, 84 → 230, 89 | bg none, border none, radius 0px, shadow none; head Georgia 32px 700 normal #2e7d5b | bg none, border none, radius 0px, shadow none; head system-ui 32px 700 normal #2e7d5b |
| outcomes card: title | yes | 1273, 42 → 347, 40 | bg none, border none, radius 0px, shadow none; head Georgia 28px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 26px 700 normal #232f42 |
| outcomes card: what was checked | yes | 1339, 240 → 415, 212 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| outcomes card: result lines | yes | 1627, 317 → 655, 314 | bg none, border none, radius 0px, shadow none; head -apple-system 14.5px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 |
| outcomes card: footnotes | yes | 1966, 222 → 993, 177 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| calendar card | yes | 2245, 2457 → 1998, 460 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 2392, 184 → 2120, 199 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 6 → 0 of 6) | 2689, 1910 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 4718, 1142 → 2473, 1272 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 5876, 185 → 3762, 186 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 6077, 293 → 3964, 317 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 19px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 6386, 59 → 4297, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| producer's note | yes | 6461, 271 → 4372, 253 | bg #fbefd9, border 1px #e8a33d, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 | bg #fffaf0, border 1px #f0dcb4, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| proofs | yes | 6748, 54 → 4641, 55 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 6818, 84 → 4712, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 6918, 55 → 4810, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**airline-month** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 20370 → 8573 px at 393, 14999 → 5700 px at 1280, 14975 → 5700 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 218 → 5423, 245 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 234, 24 → 39, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 258, 304 → 1249, 307 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 574, 268 → 1572, 161 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 859, 56 → 1749, 25 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 931, 52 → 1836, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 988, 39 → 1895, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1027, 42 → 1938, 44 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1085, 20 → 170, 19 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| outcomes card: case tiles | yes | 1161, 84 → 230, 89 | bg none, border none, radius 0px, shadow none; head Georgia 32px 700 normal #2e7d5b | bg none, border none, radius 0px, shadow none; head system-ui 32px 700 normal #2e7d5b |
| outcomes card: title | yes | 1273, 42 → 347, 40 | bg none, border none, radius 0px, shadow none; head Georgia 28px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 26px 700 normal #232f42 |
| outcomes card: what was checked | yes | 1339, 240 → 415, 212 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| outcomes card: result lines | yes | 1627, 317 → 655, 314 | bg none, border none, radius 0px, shadow none; head -apple-system 14.5px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 |
| outcomes card: footnotes | yes | 1966, 222 → 993, 177 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| calendar card | yes | 2245, 10483 → 1998, 973 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 2392, 650 → 2120, 712 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 28 → 0 of 28) | 3155, 9118 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 12744, 1142 → 2986, 1272 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 13902, 185 → 4275, 186 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 22px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 14103, 293 → 4477, 317 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 19px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 14412, 59 → 4810, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| producer's note | yes | 14487, 271 → 4886, 253 | bg #fbefd9, border 1px #e8a33d, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 | bg #fffaf0, border 1px #f0dcb4, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| proofs | yes | 14774, 54 → 5154, 55 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 14844, 84 → 5225, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 14944, 55 → 5323, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**eu-week** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 31005 → 25848 px at 393, 19346 → 17592 px at 1280, 19322 → 17592 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 242 → 17293, 267 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 258, 24 → 39, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 282, 348 → 1128, 348 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 642, 244 → 1492, 198 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 902, 56 → 1706, 70 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 974, 52 → 1822, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 1031, 39 → 1882, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1070, 42 → 1924, 44 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1128, 137 → 170, 136 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| EU header card | yes | 1304, 279 → 341, 253 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 30px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 26px 700 normal #232f42 |
| EU two reports | yes | 1599, 328 → 610, 325 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 16px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #232f42 |
| EU four tiles | yes | 1943, 90 → 951, 126 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| EU obligation cards | yes | 2057, 3730 → 2008, 3987 | bg none, border none, radius 0px, shadow none; head Georgia 21px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 20px 700 normal #232f42 |
| EU judge checked by people | yes | 14158, 215 → 14912, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| calendar card | yes | 14389, 4323 → 15133, 1451 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 14536, 262 → 15255, 326 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 6 → 0 of 6) | 14911, 2821 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 5803, 7160 → 6011, 7738 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| findings | yes | 12979, 980 → 13765, 997 | bg #fffbf2, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 14158, 215 → 14912, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 18744, 287 → 16615, 317 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 19047, 59 → 16948, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| proofs | yes | 19122, 53 → 17024, 55 | bg #ffffff, border none, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 19191, 84 → 17095, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 19291, 55 → 17193, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

**eu-month** (words and element tree of `#app` and the notice identical to the baseline at 393, 1280 and 1440: yes; page height 48382 → 27807 px at 393, 31955 → 19301 px at 1280, 31931 → 19301 px at 1440)

| Block | Same words / elements | Top, height at 1280 (px) | Baseline look | Mockup look |
| --- | --- | --- | --- | --- |
| case-set notice | yes | 0, 242 → 19002, 267 | bg #e3f1ea, border 1px #e3ded3, radius 10px, shadow none; head system-ui 16px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #1f2733 |
| title | yes | 258, 24 → 39, 131 | bg none, border none, radius 0px, shadow none; head system-ui 16px 700 normal #1f2733 | bg #232f42, border none, radius 0px, shadow yes; head Georgia 34px 700 normal #ffffff |
| aggregate strip | yes | 282, 348 → 1128, 348 | bg #faf8f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 28px 700 normal #2e7d5b | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 30px 700 normal #2a7453 |
| check counts and not-met rows | yes | 642, 268 → 1492, 236 | bg none, border none, radius 0px, shadow none; head system-ui 14px 700 normal #1b2430 | bg none, border none, radius 0px, shadow none; head system-ui 13.5px 700 normal #3f4856 |
| opening line | yes | 926, 56 → 1743, 70 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| seal bar | yes | 998, 52 → 1859, 52 | bg #e3f1ea, border 1px #2e7d5b, radius 10px, shadow none; head system-ui 16px 400 normal #1f2733 | bg #e3f1ea, border 1px #2e7d5b, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| witness notice | yes | 1056, 39 → 1919, 39 | bg none, border none, radius 0px, shadow none; head system-ui 13px 400 normal #8a6a2f | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #8a6a2f |
| core identity | yes | 1095, 42 → 1962, 44 | bg none, border none, radius 0px, shadow none; head system-ui 16px 400 normal #1f5c99 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f5c99 |
| tier note(s) | yes | 1152, 137 → 170, 136 | bg none, border none, radius 0px, shadow none; head -apple-system 13px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |
| EU header card | yes | 1329, 279 → 341, 253 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 30px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 26px 700 normal #232f42 |
| EU two reports | yes | 1623, 328 → 610, 325 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 16px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 700 normal #232f42 |
| EU four tiles | yes | 1968, 90 → 951, 126 | bg none, border none, radius 0px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 15px 400 normal #1f2733 |
| EU obligation cards | yes | 2081, 3854 → 2045, 4119 | bg none, border none, radius 0px, shadow none; head Georgia 21px 700 normal #232f42 | bg none, border none, radius 0px, shadow none; head Georgia 20px 700 normal #232f42 |
| EU judge checked by people | yes | 14920, 215 → 15576, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| calendar card | yes | 15151, 16170 → 15797, 2496 | bg #ffffff, border 1px #e3ded3, radius 10px, shadow none; head system-ui 13px 400 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 17px 700 normal #232f42 |
| calendar grid | yes | 15297, 1040 → 15919, 1371 | bg none, border none, radius 0px, shadow none; head system-ui 12px 400 normal #1f2733 | bg none, border none, radius 0px, shadow none; head system-ui 20px 700 normal #1f2733 |
| day sections | yes (shown 28 → 0 of 28) | 16451, 13538 → 0, 0 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 15px 700 normal #1f2733 | bg #f8f7f4, border 1px #e3ded3, radius 10px, shadow none; head Georgia 15px 700 normal #232f42 |
| rules / tests table | yes | 5951, 7679 → 6181, 8137 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| findings | yes | 13646, 1075 → 14333, 1093 | bg #fffbf2, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| human spot checks | yes | 14920, 215 → 15576, 205 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| trust card | yes | 31353, 287 → 18324, 317 | bg #ffffff, border none, radius 14px, shadow none; head Georgia 21px 700 normal #232f42 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head Georgia 20px 700 normal #232f42 |
| how this page was checked | yes | 31656, 59 → 18658, 60 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 14px 700 normal #6b7482 |
| proofs | yes | 31731, 53 → 18733, 55 | bg #ffffff, border none, radius 14px, shadow none; head -apple-system 16px 400 normal #1f2733 | bg #ffffff, border 1px #e3ded3, radius 14px, shadow none; head system-ui 15px 400 normal #1f2733 |
| legend | yes | 31800, 84 → 18804, 82 | bg none, border none, radius 0px, shadow none; head -apple-system 12.5px 400 normal #6b7482 | bg none, border none, radius 0px, shadow none; head system-ui 11.5px 400 normal #5f6877 |
| closing line | yes | 31900, 55 → 18902, 52 | bg none, border 1px #e3ded3, radius 0px, shadow none; head -apple-system 14px 400 normal #6b7482 | bg none, border 1px #e3ded3, radius 0px, shadow none; head system-ui 12.5px 400 normal #5f6877 |

<!-- END GENERATED CHECKS -->

## 6. The two structural findings: option B proposed, option A drawn as the alternative

The tester's P1 1 (the case-set notice, an eight-line paragraph across the full width above everything) and P1 2 (the
core's older stack, about 1,300 px at 1280 px wide, before the report's own card) change what comes first on the page,
which is structure. Ethan chose option B (2026-12-04, "B 吧", relayed by the coordinator): the report's own card first
under the title, the core's older stack after it, the case-set notice last. B is this note's proposal; A stays drawn
as the alternative. B needs a change to agent-action-capsule's verification-display spec and to this repository's
presentation contract (below), which goes to Steven with the look, beside B-lite, which needs neither.

- **Option A, kept in place, the alternative** (`build-mockups.py`; `png/<page>-mockup-*`). The notice moves into the column as a card and the older stack
  is restyled, both where they are today. The title starts lower than in the target.
- **Option B, moved, proposed** (`--variant moved`; `png/<page>-moved-*`). Under the title the report's own card comes first (the
  case tiles, title, what was checked and the result lines for the airline pages; the EU header card, two reports,
  tiles and obligation cards), with the tier note(s) that open the same region; then the core's older stack in its
  own order: the aggregate strip, the check counts and not-met rows, the opening line, the seal bar, the witness note
  and the core identity line; then the calendar and the rest of the report down to its closing line, and the case-set
  notice last, after the whole report. The mockup draws this with CSS alone (`order`, and `display: contents` on the region that holds both
  the identity line and the report card), so the document order, the reading order and the Tab order are still
  today's. That is why the frame guard accepts it (section 5), and it proves nothing about moving the elements.
  Step 2 cannot ship B as CSS order (the visual order would differ from the reading and Tab order); it would move
  the elements, and today three rules forbid that:
  - agent-action-capsule's `spec/verification-display-v0.md` section 6.2 (nothing but the aggregate, the check counts
    and the module's one line before the banner);
  - the presentation contract's page order (`spec/presentation-contract-v0.md`, section 9.1: the header chrome, L0's
    opening with the core strip, the verification banner with its witness notice, then the rest of L0; nothing a
    module supplies goes above the strip);
  - the runtime's frame guard, which enforces that order on the elements (`ts/src/evidence-graph-view.ts`,
    `stripIntact`: L0 directly after the header, the strip first in L0, the rest of L0 after the banner's parts, the
    identity line first in it).


**What B needs (for Steven to rule).** The order B changes is not only this repository's: 9.1 restates
agent-action-capsule's `spec/verification-display-v0.md` section 6.2 (main 65bba817), which is normative for every
runtime. On a verified or incomplete Result page, 6.2 lets three things come before the banner: the Result's aggregate
with any notice that qualifies it, the check counts with their not-met links, and one line from the module, "and
nothing else before the banner". A module's report card above the strip and the banner breaks 6.2 too. So B needs,
in this order:

1. an amendment to agent-action-capsule's 6.2, in generic words (6.2 names no viewer concept such as "case set"),
   through that repository's spec gate with Steven's approval of the exact head;
2. then 9.1 here, to match: its order for such a page, and its sentences "Nothing a module, a section or a composed
   layout supplies goes above it [the strip]" and "nothing else comes before the banner";
3. then the runtime's frame guard (`stripIntact` and the part-order checks in `ts/src/evidence-graph-view.ts`), to
   let the report card sit between the header and L0;
4. and evidencebook's `markCaseSet`, to place the case-set notice after the report (the notice is evidencebook's,
   outside both specs).

Two costs come with it. The guard checks structure, not numbers, so letting a module's card come first means the
first figures a reader sees could be a module's, not the core's figures from the checked Result; today's rule exists
to prevent that. And the mock-judge mark, which sits in the core strip, would come after the report's results unless
the amendment also moves it first; B as drawn shows the results above the mark.

**B-lite, the alternative that needs no spec change.** Everything the specs and the guard place stays where it is:
the header, the core's opening (the strip with its mock-judge mark, the check counts, the module's one line), the
banner with its witness notice, the core identity line, then the report's card and the rest. Only evidencebook's
case-set notice moves, from above everything to after the report, so the report's title and the core's opening are
the first screen. Option A's screenshots show this order except for the notice, which sits where option B's
screenshots show it. It changes no spec, no guard and no viewer element; the notice move is evidencebook's.

Ethan chose B (the structure); the order before the banner is Steven's (the specs). The ruling request asks Steven
for B, with the amendment above, or B-lite.

- **Folding instead of moving** (either option): the notice could show its lead sentence with the rest behind a
  disclosure, and the older stack's tiles could be dropped where the report's tiles state the same counts (the
  tester's "counts repeat" note; Sherlock2 allows the headline and the first tile to both state the counts, a third
  statement not). Folding needs elements CSS cannot add, so it is described here, not drawn.

## 6a. Each case card folds on its own (added by Ethan, 2026-12-04)

Ethan added this to #963 for Sherlock2 to confirm: every case card on the outcome and EU AI Act pages gets its own
fold. Today a card (`article.conv`, built by `renderConversation` in `ts/src/outcome-report-view.ts` and
`renderSession` in `ts/src/compliance-view.ts`) opens in place inside the toggle that lists it, and never folds by itself; only
that toggle folds. The code says so on purpose: "a conversation is never a toggle of its own" (`report-levels.ts`,
the level description, from #41) and "a conversation's body inside an open level-1 toggle, in place (never a
toggle)" (`lazyBody`).

**What it looks like.** The card's header row stays visible (`.conv-h`: the case id, the result pill, the line
naming the rules it missed or could not decide, the model and date, and the withheld-text note when there is one),
with the toggle glyph first, as every other toggle on the page has it. The body (`.conv-slot`: each rule's result,
the conversation, its proofs) folds under it. A list of cases then reads as a list of one-line rows, which is what
the tester's "every day open" finding (P2 3) asked of the days, applied to the cases inside a day.

**The nesting rule it meets.** One rule holds on every report page, SEAMS ruling 11 (`nestingProblems`,
`ts/src/report-levels.ts:206`; README "One nesting rule"): a level-2 toggle may sit inside a level-1 toggle and
nothing goes deeper. A card sits inside a level-1 toggle (for example a result line's "Show the 9 conversations"), and its body already holds level-2 toggles: "The conversation"
(`report-levels.ts:917`), the spot check (`spotCheckToggle`, `ts/src/spot-check.ts:235`), and a number's "Show
evidence" list wherever one is drawn in the body (`details.cv-ev`, level 2, `report-levels.ts:809`). A card fold
between them would put each of those three toggles deep. So the fold
needs one of two changes:

- **Option 1, the card is the level-2 toggle (recommended).** The card's fold becomes the level-2 toggle, and every
  level-2 toggle its body holds today (the conversation, the spot check, a "Show evidence" list) is shown in place
  when the card is open, no longer behind its own toggle. The rule stays as it is (two levels), the depth a reader
  clicks through stays two, and what changes is the meaning of level 2: one case, opened, instead of one part of a
  case. `report-levels.ts`'s level description (which says level 2 is "the proofs for one conversation") and
  `lazyBody` change with it; the presentation contract's 9.1 already says each L1 item is "a `details` disclosure",
  so it needs no change. Step 2's check is `nestingProblems` over all four pages with every toggle open.
- **Option 2, a third toggle level.** The card folds and "The conversation" stays a toggle inside it. That breaks
  SEAMS ruling 11 and needs Steven to change the ruling, then `nestingProblems` and `capsule_viewer.kit.check_nesting`.

**Default open state (proposed).** When the toggle that lists the cards opens, every card in it is closed (header
rows only); a list of exactly one card opens that card. A link to a card (`caseHref`, followed by `revealCase`,
which today opens every toggle around the card) also opens the card it names. Printing builds every pending body
(`beforeprint`) and, new, prints every card in an open list open: cards have never folded, so a printed list has
always shown every card's body, and a folded card on paper would lose its evidence. The other toggles print as the
reader left them, as today; a page built for no script writes
every body (`fillForNoScript`) and leaves the cards closed, as it leaves the other toggles; the view's depth
(`applyDepth`) opens the cards with the other `details.lv` toggles of the regions it opens.

**Not drawn.** The mockups cannot show it: a fold needs a `<details>` element (or a script), and the mockups add no
element. The open-day screenshots show the cards as they are today, open. Step 2 draws it.

## 7. For Sherlock2: labels and marks the layout adds

- "Week" (the calendar's eighth column head; "Wk" under 760 px) and "Blind check" with "not stated" (each week's
  cell; "not stated" alone under 760 px), "blind check" being the design target's word for the weekly person's check
  (`docs/design-targets/outcomes-report-sample.html`, its calendar lede and legend). The mockup writes "not stated" in
  every week as a placeholder, from CSS, only to show the column. In step 2 the column is a real header cell and one
  cell per week, filled from the report's own data for that week (the adjudication records the page already reads,
  `ts/src/report-view-render.ts`), and "not stated" appears only for a week that has none, drawn plainly so it does
  not read as a failure; the words come from the wording pack.
- The producer mark: roman text with a 2 px brown (`--rpt-accent-ink`) left rule instead of italics. Violet is the
  page's colour for judged results, so the rule does not use it. The legend's "producer" chip is unchanged.
- The title band's label, "Case-set report" (new words, uppercase in the band, as the target's "Monthly outcome
  report" label). The mockup draws it from CSS; step 2 takes it from the wording pack.
- The mock-judge line in the title band, as the target's sample pill: today 9.1 opens the core strip with it, and
  the frame check keeps it there, so the mockup leaves it first in the strip, at the top of the cream band. Drawing it
  in the band means the core draws it in the header chrome, a change to 9.1's sentence on the strip (before the
  banner either way, so 6.2 is unchanged). Keep it in the strip, or move it to the band?
- The case card fold (section 6a): option 1 (the card is the level-2 toggle, the conversation shown in place when
  the card is open) or option 2 (a third toggle level, which changes SEAMS ruling 11), and the default open state.
- No other word changes. A "Day by day" heading over the calendar (tester P3 12) would be a new label; not drawn,
  listed as optional.
- Should a case-set page that carries no case-set notice (built by another tool) take the new look too? Step 2 as
  proposed keys the look to the notice.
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
- Print: the page white, every day section printed open.
- The screenshots use Liberation faces (section 1); a hand look on a Mac is step 2's.
- Steven's EU design is not side by side here: it is private (ops company-oss u697). The outcomes target's first
  screen is (`png/outcomes-target-{393,1280}-first.png` beside `png/airline-month-mockup-{393,1280}-first.png`). The
  target is a hand-written sample page with other blocks and data, so there is no block-by-block table against it;
  the block-by-block record is against the baselines, which is what the brief asks for. What the first screens show
  for the blocks both have, as a picture comparison (the whole target page is for the hand look at acceptance):

  | Block | Target | Mockup (option A) |
  | --- | --- | --- |
  | Title | a full-width navy band (#232F42) with a 13 px uppercase label above a 34 px Georgia title in white, and the sample mark as a gold pill in the band | the same band, label ("Case-set report") and title; the mock-judge mark stays first in the core strip, at the top of the cream band below (section 2); the case-set notice card above the band (option A) or below the report (option B) |
  | Headline | a 26 px Georgia sentence on a cream (#F6F2EA) band, its numbers in green and violet, the most common miss highlighted gold | the runtime's headline sentence in 26 px Georgia on a full-width cream band, its numbers green, red and brown by what they count; no gold highlight (the runtime names no most common miss in that sentence) |
  | Count tiles | three white cards (radius 14 px, 1 px border, no shadow) on the cream band: a 30 px bold navy sans number with a 16 px "of N" beside it, a two-line label | white tiles (radius 10 px) on the cream band with a 3 px status-coloured top edge, a 30 px bold sans number in the status colour, the label and "of N" on one line below |
  | Section heads | a numbered 30 px navy disc beside a 26 px Georgia head and a 16 px slate lead | Georgia heads in a white card, no number (the sections are the runtime's and carry no number) |
  | Cards | white, 1 px warm border (#E3DED3), radius 14 px, no shadow, on a white page | the same |

  What still departs from the target: the sample mark sits under the band, not in it (section 7 asks to move it);
  no numbered discs; no gold highlight in the headline; count numbers in the status colour where the target's are navy.

