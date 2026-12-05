# Report views: the calendar, by-period, and one page of switchable views (design note)

Sections 1 to 5: the calendar and by-period views over the daily runs. Section 6:
one contract report page with four switchable views (capsule-viewer#801).

Status (sections 1 to 5): design for capsule-viewer#120. Builds on `docs/design/chart-spec.md`
(capsule-viewer#82, released in 0.4.0); read that first. Nothing here changes
the dataset contract of agent-action-capsule#443.

A Terms Pack month page needs two shapes the chart module does not draw: a
**calendar** (a Mon to Sun month, a cell per day) and a **by-period** table
(not met, by requirement and week). Both read the sealed dataset of the
monthly Result: its daily run records and its cases.

## Sources

| Ref | Where | What it fixes |
| --- | --- | --- |
| [120] | capsule-viewer#120 body and How ack (issuecomment-6463852182) | owner capsule-viewer; lanes come from the pack, never typed in the viewer; `out_of_scope` and `not_yet_in_force` in their own columns, never counted as met; "not run", never zero; each cell links to its evidence |
| [82] | `docs/design/chart-spec.md` | the checker, "not run", the dataset, Show evidence, the core's words |
| [daily] | capsule-viewer#82 comment 6500951953 (2026-10-29) | a monthly bundle carries its daily runs as a neutral run record type, not as `evidence_result` records |
| [brief] | Terms Pack engineering brief step 3 (2026-10-27) | Calendar4 and EUAcross5 boards |

## 1. The run record type: `daily_run`

[daily] left the name open for this item and evidencebook#107's producer. It is
**`daily_run`**, the name chart-spec.md already uses for its vectors and
golden. It is a `record_type` value, which agent-action-capsule treats as a
free string (the dataset plan's `record_types` list names it; no registry
holds the values), so it needs **no AAC REGISTRY entry and no one-way door
for Steven**. It carries no company business term. The viewer never names
it: a view reads it from the spec's `runs.filter` (chart-spec.md section 3),
so a pack that calls the record something else works unchanged.

evidencebook#107 built the dataset side only (`book result build --plan`).
Nothing in evidencebook yet appends `daily_run` records or compiles a pack's
lanes into specs. That is a separate evidencebook item, filed from this one.
Until it lands the goldens use a bundle the test sealer builds from literal
headers, as #82 did.

## 2. The shape: a view is chart specs laid out

The viewer does not get a second checker. A view is a **list of ordinary chart
specs** (chart-spec.md section 2), each checked by `checkChart`, plus a layout.
Every number a cell shows is a group `checkChart` recomputed from the rows. A
view adds only the rules that make the specs fit one grid. The one change to
`checkChart` is additive: `CheckedChart.units`, a temporal chart's every unit
in order with whether it was not run. A chart whose other key channel has no
value after `transform` has no groups, so without `units` its days would not
say which ran (a month with no not-met cases would draw blanks where the
weeks read "Not run").

A view is an entry of the existing `charts` setting, told from a chart spec by
its `view` member (a chart spec has `$schema`). No new builder setting, no new
packaging rule: `fragment` still reports `fragment-has-charts`, `static` draws
views at build time, `html` checks and draws them in the page runtime, and the
"How this page was checked" section states the SHA-256 of each entry.

```json
{ "view": "calendar",
  "lanes": [ { "id": "activity", "chart": { ...chart spec... } },
             { "id": "judgment", "chart": { ...chart spec... } } ] }

{ "view": "by-period",
  "count":   { "id": "not_met", "chart": { ...chart spec... } },
  "columns": [ { "id": "out_of_scope", "chart": { ... } },
               { "id": "not_yet_in_force", "chart": { ... } } ] }
```

Members are closed: any other member is refused (`view-unsupported-member`,
with its JSON pointer). `id` matches `^[a-z][a-z0-9_]{0,31}$` and is unique in
the view; the page draws it as code, like an axis field, never as a title. The
pack's `presentation.json` (compiled by evidencebook's `pack_compile.py`)
declares the lanes and columns; the pack compiler emits the entries. A lane the
pack doesn't declare is not drawn, because the viewer holds no lane list.

This is a **public format, a one-way door** in the sense of the #82 How ack.
Per asg-rules it is engineering's call (an additive page format with no new
product meaning and no spec text), recorded here with Sherlock2's door
confirmation. Widening the members later is additive; narrowing is a break.

### What each constituent chart must be

After `checkChart` passes, the view checks the checked chart (`CheckedChart`):

- a temporal `x` in the unit `utcyearmonthdate`, so each group is one UTC
  day (`view-chart-shape`);
- `runs: true`: the plan has exactly one window node and the chart states
  `runs`. A view is refused on a plan that cannot say "not run"
  (`view-runs-unsealed`), because a calendar that reads 0 for a day nothing
  ran is the failure #120 exists to remove;
- the aggregate is `count` (`view-chart-shape`);
- exactly one key channel besides `x` in a by-period chart, the requirement:
  `y` on a `rect`, `color` on a `bar`, `line` or `point`. The view reads it as
  "the key channel that is not `x`", not as `y`. A calendar lane has none (a
  bar of counts per day) or that one (a `rect` of day by value, for example
  the day's judgment). The subset allows no more than one, so the lane rule
  needs no check of its own.

Across the charts of one view: **the same days not run**
(`view-runs-mismatch`), compared unit by unit from `units`, so every lane
agrees on which days ran even when two lanes name different `runs.filter`
predicates. A view needs no check that the windows agree: it needs a plan with
exactly one window node, and `checkChart` already holds every chart's window
to the sealed one. A by-period's charts all group by **one field**
(`view-chart-shape`, naming both fields): the rows of its table are the union
of their values, and two vocabularies in one row would draw a wrong figure. A
calendar's window is any whole-day window the plan seals: a calendar-aligned
week, a month open through the report date, a month sealed from the 2nd. The
grid still draws whole months, and a day of it that the window does not hold is
drawn as outside the report (Calendar, below), never as a day that did not run.
(`view-window-not-months` is no longer produced.)

A refusal from `checkChart` is the view's refusal with the chart's own reason
and the chart's id in the message: one table of reasons for charts and views.

**By-period never counts a row twice.** The rows of `count` and of each
`columns` chart must be pairwise disjoint (`view-overlap`, naming the first
shared `seq`): a row counted as not met and also as `out_of_scope` is refused.
The guarantee is "disjoint across the charts the view declares". It does not
say a pack declared the right columns: `columns` may be empty, and a pack that
leaves `out_of_scope` out of it and out of `count`'s filter simply does not
show those rows. No cell is ever "met": the view has no such column, and the
`count` chart selects its verdict by `transform`.

**Which date puts a row in a day or a week.** The chart's `x` field, a
producer-set date such as `event_time_claim` (chart-spec.md section 4: never
`committed_at`). The How ack on #120 said a week by the subject's
`committed_at`; that is replaced, in the same comment thread, by this rule, so
a backfilled record lands in the week it is about, not the week it was
written. All days and weeks are UTC, and the caption says so (`chart.window`
ends "(UTC)").

## 3. Drawing

### Calendar

One `<table class="cv-cal">` per month in the window, Monday first. Padding
days outside the month are empty cells. A cell holds the day (`DD`) and:

- **a day that ran:** for each lane, in lane order, the lane id as code and the
  day's nonzero groups from that lane's chart: the count, or `key × count` for
  a lane with a key channel (a day with one `daily_run` whose
  `statement.judgment` is `not_met` draws `not_met × 1`, and `met × 0` is not
  drawn). A lane with no nonzero group that day reads a single `0`, which
  `checkChart` has shown means "ran, nothing matched" because the day ran.
  Each count carries Show evidence (chart-spec.md section 5, `valueEvidence`,
  exported and called with the group): the records it counts as links into the
  core's records section, or the `chart.evidence.none` label for a 0. That is
  the cell's link to its side-by-side.
- **a day that did not run:** the cell is hatched, reads `chart.not_run`, and
  draws no lane. The same days are not run in every lane (`view-runs-mismatch`),
  so one mark covers the cell. A record dated on such a day (chart-spec.md
  keeps it in the population) is in no cell, so the view says so once, under
  its legend: `view.unplaced` ("2 records are dated on days that did not run,
  so they are in no cell"), counting distinct records by `seq`.
- **a day outside the window** (the grid draws whole months, so a week or a
  month open through a date has days of its month the report does not cover):
  the cell is shaded and shows only its muted day number (`data-outside`). It
  reads no `chart.not_run`, no count, no `0`, no Show evidence link and has no
  day section, and no total ("N days not run") counts it: the window's days
  are the chart's units, and a day that is not a unit was never in the report.
  No cell wording is added: the caption already states the window
  (`chart.window`). The padding before the 1st stays an empty cell with no
  number (Sherlock2's what, capsule-viewer#819).

**Over a case set** (capsule-viewer#905, #909). A page built over a case set
knows it from its one case-set signal, the `caseDays` page setting evidencebook
passes (case-day.ts; the same setting the Result's cards are dated by, so the
two never disagree): the days given for the `case_bundle` records the claims
cite are the Result's case days (`caseSetDaysOf`). No view member says it, so a
chart declaration is the same on every page. With case days:

- a day that did not run, is not a case day and has no row in any of the view's
  charts reads `chart.no_cases` ("No cases"), on the calendar, the timeline's
  bands (`data-no-cases`) and by-period's notes (`period.no_case_days`). Any
  other day that did not run still reads `chart.not_run`;
- when every row the view counts or reads as a run is dated by its day's start
  as written (`{day}T00:00:00Z`, as evidencebook-skills run_case_set.py dates
  them), the day sections drop their Time column and the view says
  `calendar.day.dated-by-day` ("Records are dated by day."). One row with a
  clock time keeps the column for every row, so no time a row carries is
  hidden.

Without case days (every report.sh page) nothing changes: "Not run" means a
missing run row, and a genuine 00:00 prints.

The table is the text alternative, so there is no hidden SVG. Print keeps the
table. A calendar's seven columns are equal in width, and it fits a phone's
width with all seven weekdays (on a screen below 600 px its cells use 10 px type
and wrap long words, "Show evidence" only between its words), and a day section's record links wrap inside their cell; the
other views' tables scroll inside their own container (the same wrapper the
chart table uses). Weekday headers are core words.

### By-period

One `<table class="cv-period">`. Rows are the requirements: the union of the
values of each chart's key channel besides `x`, sorted as the checker sorts a domain, with their types kept (the charts must agree on one type). Columns, in order:

1. the requirement field, as code;
2. one column per Monday-start UTC week that has a day in the window, headed
   `period.week` ("Week of 2026-09-07", the week's Monday, which may fall
   before the window on the first week). Each cell is the `count` chart's sum
   over that week's days **that ran**; the cell also reads `period.not_run_days`
   ("2 days not run") when some of the week's days in the window did not run,
   and reads `chart.not_run` instead of a number when none of them ran. A
   requirement with no group in a week that ran reads `0` with the `none`
   label;
3. one column per `columns` entry, headed by its id as code, holding the
   window total for that requirement from that chart (sum over run days). It
   carries `period.not_run_days` for the days of the whole window that did not
   run, and reads `chart.not_run` when no day in the window ran.

`out_of_scope` and `not_yet_in_force` are therefore columns of their own and
are not in any week cell. A week cell and a column total carry Show evidence
(the union of the records of the groups they sum, as one synthetic group).

A week that straddles the window edge is one column with the days it has
inside the window. The cell never counts a day outside the sealed window.

### Calendar cells, timeline and co-failure (capsule-viewer#172, Steven's Terms Pack frames 2 and 11)

Status: additive members of the same public format. A door of the kind this
note already records (an additive page format with no new product meaning, no
spec text): engineering's call, with Sherlock2's door confirmation.

**Lane `role` and `classes` (calendar).** A calendar lane may carry `role`
(`activity`, `judgment`, `adjudication`, each on at most one lane) and, on a
keyed lane, `classes`: each value of the key channel, by its text, to `good`,
`bad` or `open`. A calendar with any `role` draws the canvas's cell; with none
it draws the lane list above, unchanged. A value with no class is refused
(`view-lane-role`): a value that counted as nothing would be a figure the page
made up. The viewer holds no list of values: the pack declares which verdicts
are good, bad or open.

The cell, from the checked groups alone: the day (a link to its section), the
activity lane's count, `judged · {good} · {bad}` (plus `{open}` when there are
some) from the judgment lane, a bar of those three shares (SVG widths) and, from
the adjudication lane, `◆ {n} recorded · all concur` or `· {k} differs` (the
lane's `good` values concur, its `bad` values differ; a lane with no `classes`
states only the count). The cell is green when at most one judged case is not
good and most are good, red when more than half are bad, and amber otherwise
(one judged case that was not met is red); a day with no judged
case is uncoloured. The legend states the three colours and the diamond. Each
day that ran has a section under the grid: the heading (weekday, month, day,
count, judged), the lanes' counts with Show evidence, and a table of the
activity lane's records (time in UTC from the chart's time field, and a link to
the record in the bundle). A day that did not run has no section and is not a
link, unless it holds a case of a case-set page: then its section says Not run,
counts nothing and lists the case (capsule-viewer#942).

**The one calendar of a report page (capsule-viewer#942).** A whole tile is one
link to its day's section, the day number stretched over the tile, so a click
anywhere on it or Enter on its focused number opens the section; only a day
whose section lists something (a case, or a record of the activity lane) is a
link, and a day with no data, a No cases day and an outside-period day link
nowhere. A calendar with no lane role keeps its counts and Show evidence
controls in its tiles and no tile is a link. On a case-set page each day's
section lists that day's cases first ("Cases this day"), each a link to its
card on the report (`#case-<id>`, the id the Result's claims carry before
`::`); where the page draws no card for a case, the click opens its record.
Under the grid the page says once how its days are dated (the report's own
dating statement: source time or record time, the sealed day or span, the
time zone caveat), never on each tile, and how many of the cases the page
dates fall outside the calendar's window, of how many ("{n} of the {total}
dated cases fall outside this calendar's window:"), followed by those cases'
links. A case is listed on the day its card gives it: when its records give two
days it is listed on none, as its card dates it on none; its record fallback is
the dating record that names it. The legend names the ◆ only when some tile
draws one. When the core draws a checked calendar, the Outcomes report draws no
Day by day of its own beside it; with none (no chart passed, or one the checker
refused) its Day by day stays the page's calendar, and there too a tile with
conversations is one link to its day's list of conversations under the grid,
each opening its card.
A producer that passes two calendar views gets two grids, each its own
evidence with its own caption; the viewer adds none (Sherlock2, #942 thread). The nouns and verbs (`calendar.activity`, `calendar.class.*`,
`calendar.adj.*`, `calendar.legend.*`) are wording-pack words: the default packs
say "cases", "met" and "not met", and a pack such as Terms Pack's overrides
them ("conversations", "resolved", "missed").

**`timeline`.** `{"view": "timeline", "lanes": [{"id", "chart", "mark",
"classes"?}]}`: the same lane charts (a count per UTC day, at most one key
channel), each drawn as a row of marks on one shared day axis, `mark` being
`tick` (a bar whose height is the count, capped) or `diamond`. A mark's colour
is its value's class. Days that did not run are hatched across every lane. The
SVG is aria-hidden; the text alternative is each lane's list of days and counts
with Show evidence. A lane's label is the wording pack's `lane.<id>.title`
when it has one, else the id as code.

**`co-failure`.** `{"view": "co-failure", "count": {"id", "chart"}, "subject":
"<field path>"}`: the chart is a by-period `count` chart (one key channel, the
requirement, over the failing rows). `subject` names the field on each row that
says which session or conversation it belongs to. The viewer recomputes the
matrix from those rows: cell (a, b) is the number of distinct subjects with a
row in both requirement a and requirement b, the diagonal is the subjects
failing that requirement, and each cell carries Show evidence for the records
it counts. A row with no subject is refused (`view-chart-shape`).

**Not drawn, because no record carries it** (filed as producer gaps on
capsule-viewer#172): spans with a duration (the "routed to a person" lane's
resolution minutes) need a start and end per record; per-case columns in the
day section (request, per-requirement squares, band, outcome, card) need the
case's own fields; "judged Oct 30 02:00" needs the daily run's time; lane
titles beyond a wording pack's. Once the case columns are drawn
(capsule-viewer#172), the card column needs no field of its own: it links to
the case's card by its case address (below). Voice follows Sherlock2: the
words above are second person in the holder's own preview and third person
when shared, set by the wording pack the page is built with.


### Case address (capsule-viewer#243)

Status: a public page-address format with no new product meaning and no spec
text. Sherlock2 confirmed the door and that it is engineering's call
(buzz://message?channel=0d760ea3-529d-4dec-b309-24184967f8e0&id=f07bb7b2af5119fd30f8a7e0712ab5669f1ac702fdb0382b2e48396c496c1bd5;
the proposal and the options it was chosen over are on the issue, first filed
as evidencebook#381).

**The address.** `#case-<case id>`, the same shape as a record's
`#record-<id>`. The case id is the one every claim id already carries
(`<case id>::<criterion>`), the key the pack's `day_record.cases` uses
(evidencebook-skills#99), such as `tau2:airline:task-29:trial-0`. A link
percent-encodes it (`caseHref`); the page decodes it. No record, pack or book
carries the address, so it names nothing a bundle does not already name.

**What it names.** The case's card on the report page: the Outcomes page's
per-conversation card (the one holding the spot check, headed "task 29,
trial 0") and the EU AI Act page's per-session card. Each carries
`data-case` with its case id. Matching is on the whole id, so `task-2` never
opens `task-29`, and a judge's `<root>/<capsule>` id never opens `<root>`.

**Valid only inside a page that draws the card.** It is a fragment of one
report page, not a permalink: it means nothing outside that page, and a page
that draws no card for the case (the EU AI Act page lists a session only
under the tests it misses) opens nothing for it.

**Resolving.** Where script runs, a page opened at the address, or whose
address changes to it, opens the card and every toggle that shows it, as
`#record-` does: each toggle around it, and the toggle of an expandable row
whose detail row holds it (the EU AI Act page's test rows, the Outcomes
page's rule rows). Cards are built when their toggle first opens and one case
can be listed under several toggles, so each toggle that lists cards says
which cases it lists, and when no card is drawn yet the page builds and opens
the first toggle in page order that lists the case. A card takes the element
id `case-<case id>` when the body that holds it is built, unless a card of
that case built earlier already holds it, so the address lands on the first
card of the case built. A case no toggle lists builds and opens nothing. A
page that runs no script builds every body in page order, as the scripted
page does when every toggle is opened, so both anchor the same card, and on
the static page the fragment is a plain link: a browser that opens
`<details>` for a fragment opens the toggles around the card. A card in an
expandable row's detail row (the EU AI Act page's test rows, the Outcomes
page's rule rows) is reached, on the static page only, by a stylesheet rule,
`tr.x-detail:has(:target)`, which shows the detail row that holds the target,
since the row's toggle is not around the card. The rule is scoped to a page
that carries the static notice, so on the scripted page the row still follows
its toggle. On the static page a row so shown cannot be collapsed while the
address names its card. A fragment that does not decode names no card.

### Words

Every new string is a core word, locked like the `chart.*` entries
(`LOCKED_ENTRIES`), and is public text for Sherlock2:

| Key | String |
| --- | --- |
| `calendar.weekday.1` to `.7` | `Mon` `Tue` `Wed` `Thu` `Fri` `Sat` `Sun` |
| `period.week` | `Week of {date}` |
| `period.not_run_days.one` / `.other` | `{n} day not run` / `{n} days not run` |
| `view.unplaced.one` / `.other` | `{n} record is dated on a day that did not run, so it is in no cell` / `{n} records are dated on days that did not run, so they are in no cell` |

Reused: `chart.not_run`, `chart.window`, `chart.derived`,
`chart.population.*`, `chart.evidence.*`, `chart.refused`. A view carries the
derived label once, a caption with its window, and a legend with each chart's
id as code and its own population (`chart.population.*`); there is no total,
because two lanes that count the same record would add it twice. A month is
drawn as its ISO `YYYY-MM` in the table caption, which needs no word. `chart.refused` names a view's reason the same way;
the reasons are `view-*` strings or a chart reason.

## 4. Packagings and the Go twin

`html`, `embedded` and `static` draw views like charts. `fragment` is
unavailable (`fragment-has-charts`). Go's offline builder checks each `charts`
entry with `go/chartspec`: a chart spec with `Check`, an entry with a `view`
member with `CheckView`, the Go twin of `ts/src/report-view.ts`
(capsule-viewer#156). Both implementations run the shared vectors in
`vectors/view-spec/`, so a Go-built page carries a view only when the same
refusals that stop the TypeScript builder passed, and the browser runtime
draws it. `Check` itself still refuses a view entry
(`chart-unsupported-member`), so a caller that does not route by `IsView`
never draws a view unchecked.

## 5. Tests

Fixtures are literal objects (`ts/test/helpers/view-fixtures.ts`), a pure
function of that file, sealed into a committed VALID bundle by the test sealer
as #82's golden is (`ts/test/testdata/views/`). The book: September 2026, a
`daily_run` on 26 of 30 days dated by `event_time_claim`, each with
`statement.judgment`; case records carrying `statement.requirement` and
`statement.verdict`, among them `out_of_scope` and `not_yet_in_force`; and an
`adjudication` record on every sixth day. The calendar declares three lanes
(`activity`, `judgment`, `adjudications`, as #120 asks for the day's
activity, judgment and adjudications), so the third is under test. The days not
run are the 10th (a Thursday) and the 28th to 30th (the last partial week, fully
not run), so a mixed week and a fully not-run week are both golden. A case on
each of the 10th, 28th and 30th and an adjudication on the 30th sit on days that did not
run (the 29th has none):
`view.unplaced` reads 4. The lane ids and requirements are a fixture's, not
the viewer's: a second pack with other ids needs no code change.

- **Goldens** (byte for byte in CI): the calendar and the by-period section of
  the sealed page, from the committed bundle and committed view specs.
- **Negative, the day with no daily run:** the 2026-09-10 cell reads
  "Not run", not `0`, in every lane, and the old rendering (a view that counted
  the day as `0`, here the spec's own stated values) is refused by
  `chart-aggregate-mismatch`.
- **A week column:** the week of the 7th reads its sum plus "1 day not run"; the
  week of the 28th is fully not run and reads "Not run", never `0`. A column
  total carries "4 days not run".
- **A window that is not whole months:** a week, a month open through a date
  and a month sealed from the 2nd are positive vectors (`pos-calendar-week`,
  `pos-calendar-month-open-through-a-date`, `pos-calendar-window-from-the-2nd`);
  `ts/test/report-view-window.test.ts` draws them, both calendar forms, and
  holds each outside day to its muted number alone.
- **Refusals**, one case each, every negative naming the positive it changes:
  `view-unsupported-member`, `view-chart-shape` (a month unit, a `sum`, a
  keyless chart in a by-period, charts grouping by different fields),
  `view-runs-unsealed` (a plan with no window node), `view-runs-mismatch`
  (two lanes naming different run records), `view-overlap`, a constituent chart that fails its own
  check (`chart-field-missing` on a view field absent from the dataset), a view
  with no dataset (`chart-no-dataset`). A bar keyed by `color` as the
  requirement draws the same table as the `rect` keyed by `y`; a keyed lane
  that matches nothing reads `0` on every day that ran; a requirement field
  holding more than one type is refused (`view-chart-shape`). A chart's own
  refusal keeps its pointer, prefixed with the entry's (`/lanes/1/chart/...`).
- **Pages:** html (checked and drawn), static (drawn at build time, passes
  `static-carries-script`), fragment (unavailable), a failed bundle (no L1),
  and a mismatching view (notice, never the table).
- **5a:** every nonzero cell value has Show evidence whose records are in the
  core's records section; every zero has the `none` label.
- **Shared vectors** (`vectors/view-spec/`, capsule-viewer#156): the positives
  of every view kind and a negative per refusal above, each naming its base,
  generated from the fixtures above and run by `ts/test/view-spec-vectors.test.ts`
  and by `go/chartspec`. A vector states the reason and the pointer a refusal
  carries, and, for a view that draws, each chart's recomputed values and the
  co-failure matrix.
- **Go:** `go/emitter` builds a page from the committed bundle and view entries
  and carries every kind; a failing view refuses the build.
- **Empty category domain:** a by-period month with no not-met cases still
  reads "Not run" on the weeks no run covered (`units`).
- **Browser:** the calendar and the table, scripts on and off, print and 390 px,
  no CSP violation.

## 6. One page, four views (capsule-viewer#801)

Status: design for capsule-viewer#801 Requirements 1 to 3 and Steven's
2026-12-05 additions; Requirement 4 (the Goose deal History view set, after
the freeze) is not in it. How ack:
https://github.com/action-state-group/capsule-viewer/issues/801#issuecomment-7444665964.

### Sources

| Ref | Where | What it fixes |
| --- | --- | --- |
| [u1635] | ops `neutral` u1635, Steven 2026-12-02 03:12Z | one template, four views of one Result, All obligations first; a regular page is the size target; u1629's order (result, counts, Not met links, banner) stands |
| [s1205] | capsule-viewer#801 comment 7433149208, Steven 2026-12-05 | "1st do overall, then by day/week, then by contact and other, selectable at the top, but it should include all the same conversation and tool information"; only the selected view is drawn; each conversation once per view; days not recorded rather than inferred |
| [spot] | capsule-viewer#801 comment 7443427280 | the airline spot check appears once in the selected view; the page is "less wordy" |
| [r16] | evidencebook#1209 comment 7330029499 and #801's Constraints | the person is the committed field `counterparty_ref`; a copy for anyone else carries the commitment only, never the opening |

### What the page repeats today

Measured on `main` at 7ddc87c0 with `ts/test/report-views-measure.test.ts`
(jsdom, every drawer opened, text above the trust section). The EU week page
(`eu-case-set-week`, the quickstart page Steven read) names its 10
conversations 744 times, one of them 115 times; all 744 are in the
requirement section ("What was checked" and "Where requirements were Not
met"), because each requirement's drawer draws the full card of every
conversation it lists. The airline week page names them 192 times, 172 in
the rule drawers (219,799 words). With every drawer closed the two pages
read 6,947 and 1,401 words above the trust section. The rest of the page
stacks the other views: the obligation cards, Findings, the judge's blind
checks and the calendar all sit one after another.

### The switcher

One component, `viewSwitcher` in `ts/src/report-front.ts`, which
`ts/src/contract-report.ts` draws once for every grouping (`lines`, `groups`,
`generic`), so the three pages keep one template (C in capsule-viewer#556).
It sits in L0 after the module's header and counts (the core strip and the
Result line stay above it, as u1629 orders) and before the view's body; the
trust section and Technical details stay below every view, outside the
switcher (capsule-viewer#693 owns them).

It is a native radio group: a `<fieldset>` with a legend and one
`<input type="radio">` plus `<label>` per view, in Steven's order: All
obligations, By day / week, By contact, By obligation. Every view is always
listed; a view the Result cannot fill says why inside it (below), so the
tabs are the same on every page.

**State** is the checked radio and nothing else: no URL member, no storage.
Every open starts on All obligations. The one exception is an address: a
page opened at `#case-<id>` (section 3, Case address) shows the panel that
holds that address, which is All obligations (below).

**Panels.** Each view is a panel (`[data-view-panel="all|day|contact|obligation"]`).
On the page that runs script only the checked panel is shown; the others
are `hidden`. A panel's body is built the first time its view is checked,
through the same `deferBody` machinery a toggle uses, so the page holds no
other view's rows until the reader asks for them, and re-checking a view
never builds it again. When a panel's body is built, the steps a built
toggle body gets today run on it: `expandMarksIn`, `anchorCases`, the
host's depth (`applyDepth` on the panel), and the core's "Cited by" scan
(evidence-graph-view.ts) for the records it cites.

**No script.** The `static` packaging builds every pending body before it
serializes the page (presentation-builder.ts, `fillForNoScript`); the
panels register as pending bodies, so it builds every panel in view order.
A stylesheet rule shows the panel of the checked radio and hides the rest
(`.cv-views:has(#cv-view-day:checked) [data-view-panel="day"]`), so the
switch works with no script from `file://` and no network. A panel that
holds the page's `:target` is shown whichever radio is checked, so a
fragment link still lands on a visible card.

### What each view holds

Each view is built from the one model its grouping already reads
(`LinesModel`, `ComplianceModel`, the generic rows); no view reads anything
another view does not. A conversation's card (its conversation, its tools,
its spot check, its rules: today's level-2 card, built by the grouping's own
card builder, `renderConversation` or `renderSession`) is drawn **at most
once per view**. Every other place a view names that conversation is a
compact row: its name, its verdict for the row's requirement and a link to
its card in the same panel. A requirement's drawer lists those rows, never
full cards; that is the change that removes the repetition measured above.

- **All obligations** (default). The module's header and counts (Outcomes:
  the tiles, title and meta; EU: the header card, pins, reports and tiles;
  generic: its header); one row per requirement (Outcomes: the lines table;
  EU: the "What was checked" table; generic: its rows), each non-zero count
  a link to the claims it counts (an expandable row whose detail lists the
  compact rows, as the Not met links do today); then the report-wide parts
  that belong to no other view, each once: Findings, the judge's blind
  checks, canvas notes, the Same customer section, Not yet in force; then
  the conversation list, each conversation's card once. The EU obligation
  cards leave this view: they are the By obligation view's (below), so the
  requirements are not drawn twice here.
- **By day / week.** The producer's checked calendar (sections 2 and 3),
  moved into this panel by the core, with a Day / Week choice in the panel
  (a second radio group, the same rules). Day: the calendar and its day
  sections as today. Week: one row per Monday-start UTC week of the
  calendar's window, built from the calendar's own checked units and
  groups through the by-period week bucketing (`renderByPeriod`'s weeks,
  extracted, not copied): each lane's count summed over the week's days
  that ran, "N days not run", "Not run" for a week none of whose days ran,
  "No cases" for a case-set day with no case, and Show evidence on every
  non-zero cell. Under the grid, the conversations each day or week lists
  are compact rows; each conversation's card is drawn once in this panel,
  under the first day that lists it. A Result with no checked calendar
  says days are not recorded for it (`viewset.day.none`) and draws no day
  and no week: it never dates conversations by their claims' or records'
  times. This retires the Outcomes page's own Day by day fallback
  (`renderCalendar` in outcome-report-view.ts, capsule-viewer#942), which
  dated conversations by their records when no calendar was passed; that is
  a "what" Sherlock2 confirms before it is built.
- **By contact.** One row per contact: the contact's label, how many
  conversations, and the contact's results across the requirements (met,
  not met, could not decide; a requirement none of the contact's
  conversations reached reads "not run", never 0), each non-zero count
  linking to its claims; under it the contact's conversations, each card
  once. Conversations with no contact form one last row, "No contact
  recorded", so the view still counts every claim. Where the key comes from
  and what a copy shows are under Contacts, below. A Result with no contact
  key for any conversation says it records no contact (`viewset.contact.none`)
  and draws no rows.
- **By obligation.** One requirement at a time, picked from a list of the
  requirements (a radio group, the same rules; the first requirement in the
  All obligations order is checked on open). The picked requirement shows
  its decided obligation card where the grouping has one (the EU obligation
  card), its counts, and its claims as rows: conversation, verdict, link,
  each conversation's card once under its row. Requirements are keyed by
  `(contract_ref, requirement_ref)`, as the generic rows key them
  (generic-report-view.ts), so two contracts' requirements with one name
  stay apart. Producer charts that are per requirement (`co-failure`) are
  moved into this panel by the core.

**Where the core's charts go.** Today the core draws the producer's charts
before the module and puts them at the head of L1, or, on the EU page, into
the module's `[data-charts-slot]` (`placeChartsInSlot`), which then decorates
the calendar. Every contract report page now leaves slots in its panels:
`calendar`, `timeline` and `by-period` entries go to the By day / week
panel's slot; `co-failure` goes to By obligation's; a plain chart spec goes
to All obligations'. A refused entry's notice goes where its kind would.
The charts are built and placed when the page is drawn, as today, so the
EU decoration still runs once on placement; they sit in a hidden panel
until it is shown. Pages with no switcher (every non-report page) keep the
charts at the head of L1.

### Counting: every view counts the same claims

The unit every view counts is the Result's claim (`<case id>::<criterion>`,
a verdict). Each view **partitions** the Result's claims: every claim falls
in exactly one cell of each view's claim counts, a catch-all row included
("No contact recorded", "Not dated in this calendar's window"), so each
view's claim totals by verdict equal the sealed aggregate's. The tier rules
the module already applies stay: informational rows, not yet in force and
failed claims keep their own columns and notes in every view, and the
must-have totals note (contract-report.ts) is drawn once, above the
switcher. The calendar's lanes count records, not claims, by their own
population (`chart.population.*`), as today; the By day / week view states
both and never adds a lane count to a claim count. A record dated on a day
that did not run stays in `view.unplaced`, and a case the calendar does not
place stays in the "outside this calendar's window" list (section 3).

### Contacts and what a copy shows

The contact key, per conversation, from the first source the Result carries
for any of its conversations (one view never mixes two sources):

1. the committed field `counterparty_ref` of the case's `subject_root`
   record, where the bundle carries it (evidencebook#1209: a case book's
   person). Its value in a bundle is a salted commitment; the opening stays
   in the holder's store and no bundle carries it;
2. the producer's `x-<pack>.subject_history` handle, read by
   `readSubjectHistory` and used only where it already groups customers
   (`grouped`: the operator tier on the holder's own copy, or a shared
   member salted per share). The page's own audience gates it too: on a
   copy made for someone else (`trust.copy` is `shared`) an operator-tier
   handle is not used, whatever the document says.

**Labels.** Every copy draws contacts as "Person 1" to "Person N"
(`viewset.contact.label`), numbered by the order of each contact's first
conversation in the Result's claims, so the same Result draws the same
labels on every render and in every view. No commitment, handle or opening
is written into the page as text or as an attribute (`data-handle` is not
drawn in this view). A person's name may appear only on the holder's own
copy and only from an opening the page is given; no bundle carries openings
and no producer passes them to a page today, so no name is drawn and no
openings input is added here. Disclosure does not widen.

### Addresses

`#case-<id>` (section 3, Case address) stays the public address of a case's
card on the page, and names the card in **All obligations**: that panel
lists every conversation. Cards in the other panels carry
`data-case` and the panel-scoped id `cv-<view>-case-<id>`, and the compact
rows in a panel link to the card in that panel. A page opened at, or
navigated to, `#case-<id>` checks All obligations and opens the card there
(`revealCase`), so an address never lands on a hidden card. On the page
with no script, the `:target` rule above shows the panel holding it.
Expandable-row ids (`cr-x-*`) and Show evidence ids take the panel's view as
a prefix outside All obligations, so no id is drawn twice.

### Not in this change

The bare Result page the core draws when no report module applies
(`renderResultPage` in evidence-graph-view.ts: claim ids by verdict, no
wording pack, no conversation) is the core's fallback, not the report
template, and keeps its single list. The trust section and Technical
details are capsule-viewer#693's. No record, producer, spec or public
format changes; `#case-` keeps its meaning.

### Words

New words are core words in every contract-report pack (the `viewset.*`
keys), public text for Sherlock2's wording review:

| Key | String |
| --- | --- |
| `viewset.legend` | `View` |
| `viewset.all` | `All obligations` |
| `viewset.day` | `By day / week` |
| `viewset.contact` | `By contact` |
| `viewset.obligation` | `By obligation` |
| `viewset.day.day` / `viewset.day.week` | `Day` / `Week` |
| `viewset.day.none` | `Days are not recorded for this Result: it carries no daily run records, so this view has no days to show.` |
| `viewset.contact.label` | `Person {n}` |
| `viewset.contact.unknown` | `No contact recorded` |
| `viewset.contact.none` | `This Result records no contact for its conversations.` |
| `viewset.obligation.pick` | `Obligation` |

The Outcomes pack may say "rule" where the core says "obligation" (`All
rules`, `By rule`), as its other words do; that is part of the same review.

### Tests

- **Switcher** (jsdom, every fixture in `contract-report-cases.ts` and the
  four quickstart week pages): four views in order, All obligations checked
  on open; only the All panel's body is built before a switch; checking a
  view builds it once and hides the others; checking it again builds
  nothing.
- **Counts:** per fixture and view, the claim totals by verdict equal the
  sealed aggregate's; every non-zero claim count links to its claims; a
  record in two lanes, a record on a day that did not run, a case outside
  the window and a Result with no calendar each count as section 3 says.
- **Once per view:** with every drawer of the panel opened, each case has
  at most one card in it; the card's conversation, tool and spot check text
  is the same in every view (compared on the opened card's text, not its
  bytes, since its ids are panel-scoped).
- **Measure:** `report-views-measure.test.ts` per fixture: words with every
  drawer closed, names with every drawer opened, per view; the PR body
  reports before and after, and the airline spot check counted once in the
  selected view.
- **Contacts:** a shared copy given an operator-tier handle, a handle not
  salted per share, a `counterparty_ref` commitment, mixed sources and a
  single contact: labels only, never grouped where the rules say not, and
  the serialized page holds no handle, commitment or opening string.
- **Addresses:** opening the page at `#case-<id>`, following a row link
  after a switch, and the static page with no script, in the browser: the
  target card is visible each time.
- **Browser** (headless Chrome, existing harness), script on and off: every
  view, Day / Week and the requirement pick operated by click, one Show
  evidence opened; at 1280 px the first screen holds the aggregate, the
  module line and the counts; at 393 px no sideways scroll in any view.
- **Goldens:** the contract-report closed and open goldens record the
  default view; one golden per fixture and view records each other view.
