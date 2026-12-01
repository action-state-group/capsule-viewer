// SPDX-License-Identifier: BSD-3-Clause
/**
 * What the contract report brings to the anti-hardcode check (capsule-viewer#533, family 3;
 * receipt-view-model.md section 5): where its sources resolve and the derivations its values name. The
 * traversal is receipt-anti-hardcode.ts's `check`, imported and not edited here.
 *
 * Sources: `bundle:/<pointer>` into the sealed bundle the page was drawn from; `words:<id|sha256|base.id|
 * base.sha256>` the wording layers the page was given (the same `Words` the card drew with, recomputed here).
 */
import type { ResultClaim } from "@action-state-group/agent-action-capsule";
import type { Words } from "../../src/contract-report-wording.js";
import {
  tallyJudges,
  witnessEntries,
  type JudgeTally,
} from "../../src/report-provenance.js";
import { parseJudgeProbabilities } from "@action-state-group/agent-action-capsule";
import { NOT_STATED } from "@action-state-group/agent-action-capsule";
import type { Session } from "../../src/compliance.js";
import { sessionStatus } from "../../src/compliance-view.js";
import {
  conversationStatus,
  groupMissedReasons,
} from "../../src/outcome-report-view.js";
import type { Conversation } from "@action-state-group/agent-action-capsule";
import type { TierOf } from "../../src/evidence-contract.js";
import { VIEWER_BUILD } from "../../src/viewer-build.js";
import { pointer, type Adapter } from "./receipt-anti-hardcode.js";

/**
 * `claims`: the Result's claims as the AAC library reads them from the bundle (buildResultRoot), by id, for the
 * states a claim's raw fields do not hold (whether its proofs verified, whether its evidence is there).
 */
export type ReportInputs = {
  bundle: unknown;
  words: Words;
  claims?: ReadonlyMap<string, ResultClaim>;
  /**
   * The judge tally of each list of claims a judge figure names (`data-ptr`), worked out before the check runs
   * (`tallyFor`), as report-provenance.ts tallyJudges counts the library's records and claims.
   */
  tallies?: ReadonlyMap<string, JudgeTally>;
  /**
   * The card's model, rebuilt here from the bundle by the model's own builder over the library's reading (the EU
   * page's buildComplianceModel): a `model:<pointer>` source reads the field there.
   */
  model?: unknown;
  /** The groups page's totals caveats (contract-report.ts totalsCaveats over the library's Result and presentation). */
  caveats?: unknown;
  /** The bundle's digest, recomputed by the library (bundleDigest). */
  digest?: string;
  /** The tier the page reads for a row (contract-report.ts tierReader over the contract it was given), if any. */
  tierOf?: TierOf;
};

/** Every judge tally the page's figures name, by their source list. */
export async function tallyFor(
  root: ParentNode,
  inputs: ReportInputs,
  records: Parameters<typeof tallyJudges>[0],
): Promise<Map<string, JudgeTally>> {
  const out = new Map<string, JudgeTally>();
  for (const node of root.querySelectorAll('[data-derive^="judge@"]')) {
    const refs = node.getAttribute("data-ptr") ?? "";
    if (out.has(refs)) continue;
    const ids = refs
      .split(" ")
      .map((r) => pointer(inputs.bundle, r.slice("bundle:".length)))
      .map((c) => (isObj(c) ? c["id"] : undefined));
    const claims = ids.map((id) =>
      typeof id === "string" ? inputs.claims?.get(id) : undefined,
    );
    if (claims.some((c) => c === undefined)) continue;
    out.set(refs, await tallyJudges(records, claims as ResultClaim[]));
  }
  return out;
}

/** The verdict a claim is shown with (generic-report-view.ts shownVerdict), from the library's reading. */
const shownVerdict = (c: ResultClaim): string =>
  c.failed ? "failed" : c.support === "supported" ? c.verdict : "unsupported";

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function resolveReport(ref: string, inputs: ReportInputs): unknown {
  const colon = ref.indexOf(":");
  const scheme = ref.slice(0, colon);
  const rest = ref.slice(colon + 1);
  if (scheme === "bundle") return pointer(inputs.bundle, rest);
  if (scheme === "model") return pointer(inputs.model, rest);
  // The build of the code that drew the page (viewer-build.ts).
  if (scheme === "build")
    return (VIEWER_BUILD as unknown as Record<string, unknown>)[rest];
  // A word of the pack the page drew with, read as text (a part of it the page shows on its own).
  if (scheme === "entry")
    return Object.hasOwn(inputs.words.entries, rest)
      ? inputs.words.entries[rest]
      : undefined;
  if (scheme === "words") {
    const s = inputs.words.source as unknown as Record<string, unknown>;
    const [a, b] = rest.split(".");
    const at = a === undefined ? undefined : s[a];
    return b === undefined ? at : isObj(at) ? at[b] : undefined;
  }
  return undefined;
}

/** What a derivation names says about its sources' values (recomputed here, never read off the page). */
export function deriveReport(
  how: string,
  values: unknown[],
  refs: readonly string[] = [],
  inputs?: ReportInputs,
  el?: Element,
): string | null | undefined {
  const v = values[0];
  // A list of no claims names the bundle itself.
  const listed = refs.length === 1 && refs[0] === "bundle:" ? [] : values;
  const ids = listed.map((c) =>
    isObj(c) && typeof c["id"] === "string" ? c["id"] : undefined,
  );
  const library = (id: string | undefined): ResultClaim | undefined =>
    id === undefined ? undefined : inputs?.claims?.get(id);
  const all = [...(inputs?.claims?.values() ?? [])];
  const sameSet = (want: readonly string[]): boolean => {
    const got = new Set(ids);
    return (
      !ids.some((id) => id === undefined) &&
      got.size === ids.length &&
      got.size === want.length &&
      want.every((id) => got.has(id))
    );
  };
  // The claims a page counts: those in force (not later), less the informational rows where it was given tiers.
  const counted = (): string[] =>
    all
      .filter(
        (c) =>
          !c.later &&
          inputs?.tierOf?.(c.contractRef, c.requirementRef) !== "informational",
      )
      .map((c) => c.id);
  // A row: every claim of the Result with the contract and requirement of the row the figure sits in (its
  // toggle's data-contract and data-row), in force or later as the section it sits in.
  const wholeRow = (): boolean => {
    const row = el?.closest("[data-row][data-contract]");
    if (row === null || row === undefined) return false;
    const contract = row.getAttribute("data-contract");
    const requirement = row.getAttribute("data-row");
    const later = el?.closest(".later-section") != null;
    return sameSet(
      all
        .filter(
          (c) =>
            c.contractRef === contract &&
            c.requirementRef === requirement &&
            c.later === later,
        )
        .map((c) => c.id),
    );
  };
  const judgeAt = /^judge@([^:]+):(.+)$/u.exec(how);
  const judge = judgeAt?.[2];
  if (judge !== undefined) {
    // The claims the line counts must be the population the card names: the generic page, every claim; the EU
    // page, every claim its model's sessions hold.
    const population =
      judgeAt![1] === "all"
        ? all.map((c) => c.id)
        : judgeAt![1] === "lines"
          ? (
              (
                inputs?.model as
                  | {
                      conversations?: {
                        criteria: { claim?: { id: string } }[];
                      }[];
                    }
                  | undefined
              )?.conversations ?? []
            ).flatMap((c) =>
              c.criteria.flatMap((cr) =>
                cr.claim === undefined ? [] : [cr.claim.id],
              ),
            )
          : judgeAt![1] === "groups"
            ? (
                (inputs?.model as { sessions?: Session[] } | undefined)
                  ?.sessions ?? []
              ).flatMap((s) =>
                s.tests.flatMap((t) =>
                  t.claim === undefined ? [] : [t.claim.id],
                ),
              )
            : undefined;
    if (population === undefined || !sameSet(population)) return null;
    const tally = inputs?.tallies?.get(refs.join(" "));
    if (tally === undefined) return null;
    const [a, i, b] = judge.split(".");
    const n = (x: number): string => x.toLocaleString();
    if (a === "pin") {
      const pin = tally.pins[Number(i)];
      if (pin === undefined) return null;
      return b === "count"
        ? n(pin.count)
        : b === "model"
          ? (pin.model ?? null)
          : deriveReport("shortdigest", [pin.digest]);
    }
    if (a === "checker") {
      const c = tally.checkers[Number(i)];
      if (c === undefined) return null;
      return b === "count" ? n(c.count) : deriveReport("quoted", [c.ref]);
    }
    if (a === "recomputed")
      return n(
        tally.checkers.reduce((x, c) => x + c.count, 0) +
          tally.recomputedUnnamed,
      );
    const v = (tally as unknown as Record<string, unknown>)[a ?? ""];
    return typeof v === "number" ? n(v) : null;
  }
  const sure = /^judgesure:(.+)$/u.exec(how)?.[1];
  if (sure !== undefined) {
    // report-levels.ts judgeNote: the judge backend's line, its probability of the verdict as a percentage.
    if (typeof v !== "string") return null;
    const p = parseJudgeProbabilities(v).probabilities?.[sure];
    return p === undefined ? null : String(Math.round(p * 100));
  }
  if (how === "bundledigest") return inputs?.digest ?? null;
  if (how === "witnessstubs" || how === "witnessmalformed") {
    // report-provenance.ts witnessEntries: a stub is a full receipt marked is_stub; malformed, not a receipt.
    const entries = witnessEntries({ witnesses: v });
    return entries
      .filter((e) => (how === "witnessstubs" ? e.stub : e.malformed))
      .length.toLocaleString();
  }
  const caveat = /^caveat:(.+)$/u.exec(how)?.[1];
  if (caveat !== undefined) {
    const n = pointer(inputs?.caveats, `/${caveat.split(".").join("/")}`);
    return typeof n === "number" ? n.toLocaleString("en-US") : null;
  }
  // A session's status counts, its first and last dated day, a session's exceptions (compliance-view.ts rules).
  const status = /^status:(.+)$/u.exec(how)?.[1];
  if (status !== undefined)
    return Array.isArray(v)
      ? v
          .filter((s) => sessionStatus(s as Session, inputs?.tierOf) === status)
          .length.toLocaleString()
      : null;
  if (how === "dayfirst" || how === "daylast") {
    if (!Array.isArray(v)) return null;
    const days = v
      .map((s) => (s as Session).day)
      .filter((d) => d !== NOT_STATED)
      .sort();
    return (how === "dayfirst" ? days[0] : days[days.length - 1]) ?? null;
  }
  if (how === "sessionexceptions")
    // The session the figure sits in: its card names its id.
    return isObj(v) &&
      Array.isArray(v["tests"]) &&
      v["conversationId"] ===
        el?.closest("[data-session]")?.getAttribute("data-session")
      ? (v["tests"] as { verdict?: unknown }[])
          .filter((t) => t.verdict === "not_met")
          .length.toLocaleString()
      : null;
  if (how === "rowcount")
    return Array.isArray(v)
      ? v
          .reduce(
            (n: number, o) =>
              n + ((o as { rows?: unknown[] }).rows?.length ?? 0),
            0,
          )
          .toLocaleString()
      : null;
  if (how === "population") {
    // compliance-view.ts population: the sessions a test applied to, of the test the figure is drawn for (its
    // table row's criterion; an obligation's worst line, the test of its section with the most results of the
    // line's kind, the first of equals).
    const [total, notApplicable, notYet] = values;
    const rowAt = refs[1]?.replace(/^model:/u, "").replace(/\/[^/]*$/u, "");
    if (
      rowAt === undefined ||
      refs.length !== 3 ||
      refs[0] !== "model:/totalSessions" ||
      refs[1] !== `model:${rowAt}/notApplicableCount` ||
      refs[2] !== `model:${rowAt}/notYetInForceCount`
    )
      return null;
    const row = pointer(inputs?.model, rowAt);
    if (!isObj(row)) return null;
    const tr = el?.closest("tr[data-criterion]");
    const worst = el?.closest("[data-worst]");
    if (tr != null) {
      if (tr.getAttribute("data-criterion") !== row["criterionId"]) return null;
    } else if (worst != null) {
      const field = (
        {
          not_met: "notMetCount",
          unverified: "unverifiedCount",
          undecided: "notEvaluableCount",
        } as Record<string, string>
      )[worst.getAttribute("data-worst") ?? ""];
      // The section's tests: the rows drawn in the same table body, in the model's order.
      const drawnIds = new Set(
        [
          ...(el?.closest("tbody")?.querySelectorAll("tr[data-criterion]") ??
            []),
        ].map((t) => t.getAttribute("data-criterion")),
      );
      const key = el
        ?.closest("[data-obligation]")
        ?.getAttribute("data-obligation");
      const obligation = (
        (
          inputs?.model as
            | { obligations?: Record<string, unknown>[] }
            | undefined
        )?.obligations ?? []
      ).find((o) => o["key"] === key);
      const rows = (
        (obligation?.["rows"] ?? []) as Record<string, unknown>[]
      ).filter((r) => drawnIds.has(r["criterionId"] as string));
      let pick: Record<string, unknown> | undefined;
      for (const r of rows)
        if (Number(r[field ?? ""] ?? 0) > Number(pick?.[field ?? ""] ?? 0))
          pick = r;
      if (field === undefined || pick !== row) return null;
    } else return null;
    return typeof total === "number" &&
      typeof notApplicable === "number" &&
      typeof notYet === "number"
      ? (total - notApplicable - notYet).toLocaleString()
      : null;
  }
  // The Outcomes page: counts of a conversation's rules, and of the conversations a rule's row counts. The
  // pick of each is the page's (outcome-report-view.ts isMiss, notApplying, the rule row's column picks).
  const outcome = /^outcome:(.+)$/u.exec(how)?.[1];
  if (outcome !== undefined) {
    const conv = v as {
      conversationId?: string;
      criteria?: { verdict: string }[];
    };
    if (!isObj(v) || !Array.isArray(conv.criteria)) return null;
    if (
      conv.conversationId !==
      el?.closest("[data-conversation]")?.getAttribute("data-conversation")
    )
      return null;
    const verdicts = conv.criteria.map((c) => c.verdict);
    const notApplying = (x: string): boolean =>
      x === "not_applicable" || x === "out_of_scope";
    const n =
      outcome === "misses"
        ? verdicts.filter((x) => x === "not_met").length
        : outcome === "applied"
          ? verdicts.filter((x) => !notApplying(x)).length
          : outcome === "outofscope"
            ? verdicts.filter((x) => x === "out_of_scope").length
            : outcome === "na"
              ? verdicts.filter((x) => x === "not_applicable").length
              : undefined;
    return n === undefined ? null : n.toLocaleString();
  }
  const convStatus = /^convstatus:(.+)$/u.exec(how)?.[1];
  if (convStatus !== undefined) {
    // outcome-report-view.ts conversationStatus over the conversations (a page without a contract has no gating).
    if (!Array.isArray(v)) return null;
    const kinds = convStatus.split("+");
    return v
      .filter((c) =>
        kinds.includes(conversationStatus(c as Conversation, undefined)),
      )
      .length.toLocaleString();
  }
  const reason = /^missedreason(label)?:(.+)$/u.exec(how);
  if (reason !== null) {
    // outcome-report-view.ts groupMissedReasons over the missed conversations, with the page's own words.
    if (!Array.isArray(v)) return null;
    const model = inputs?.model as { terms: unknown } | undefined;
    const missed = (v as Conversation[]).filter(
      (c) => conversationStatus(c, undefined) === "missed",
    );
    const group = groupMissedReasons(
      missed,
      model?.terms as never,
      inputs?.words,
    ).find((g) => g.key === reason[2]);
    if (group === undefined) return null;
    return reason[1] === undefined
      ? group.conversations.length.toLocaleString()
      : group.label;
  }
  if (how === "rulecount")
    return Array.isArray(v)
      ? v
          .reduce(
            (n: number, c) =>
              n + ((c as { criteria?: unknown[] }).criteria?.length ?? 0),
            0,
          )
          .toLocaleString()
      : null;
  if (how === "firstyear") {
    // The year of the first day of the report's days (outcome-report-view.ts reportTitle).
    const date = Array.isArray(v)
      ? (v[0] as { date?: string } | undefined)?.date
      : undefined;
    return date === undefined ? null : (/^(\d{4})-/u.exec(date)?.[1] ?? null);
  }
  if (how === "verdictprob") {
    // outcome-report-view.ts verdictProbability: the judge's probability of the verdict its claim drew.
    const cr = v as {
      probabilities?: Record<string, number>;
      claim?: { verdict?: string };
      verdict?: string;
    };
    if (!isObj(v)) return null;
    const p = cr.probabilities?.[cr.claim?.verdict ?? cr.verdict ?? ""];
    return p === undefined ? null : p.toFixed(2);
  }
  const ruleCount = /^rulecount:([^:]+):(.+)$/u.exec(how);
  if (ruleCount !== null) {
    const [, column, ref] = ruleCount;
    if (ref !== el?.closest("tr[data-rule]")?.getAttribute("data-rule"))
      return null;
    const picks: Record<string, (x: string) => boolean> = {
      not_met: (x) => x === "not_met",
      met: (x) => x === "met",
      undecided: (x) => x === "not_evaluable" || x === "no_claim",
      unverified: (x) => x === "failed" || x === "unsupported",
      out_of_scope: (x) => x === "out_of_scope",
      na: (x) => x === "not_applicable",
    };
    const pick = picks[column ?? ""];
    if (pick === undefined || !Array.isArray(v)) return null;
    return v
      .filter((c) =>
        (
          c as {
            criteria: {
              checkId: string;
              criterionId: string;
              verdict: string;
            }[];
          }
        ).criteria.some(
          (cr) => `${cr.checkId}.${cr.criterionId}` === ref && pick(cr.verdict),
        ),
      )
      .length.toLocaleString();
  }
  if (how === "casetask" || how === "casetrial") {
    // report-levels.ts caseParts: `…:task-<n>:trial-<m>` of the session part of an id (before "::").
    if (typeof v !== "string") return null;
    const sep = v.indexOf("::");
    const parts = (sep > 0 ? v.slice(0, sep) : v).split(":");
    const at = parts.findIndex((p) => /^task-[0-9]+$/u.test(p));
    if (at === -1) return null;
    return how === "casetask"
      ? parts[at]!.slice("task-".length)
      : (/^trial-([0-9]+)$/u.exec(parts[at + 1] ?? "")?.[1] ?? null);
  }
  if (how === "judgeconfidence") {
    if (typeof v !== "string") return null;
    const c = parseJudgeProbabilities(v).confidence;
    return c === undefined ? null : c.toFixed(2);
  }
  const rowsIn = /^trustrows:(.+)$/u.exec(how)?.[1];
  if (rowsIn !== undefined) {
    // A trust pill counts the trust rows drawn in its state, in its own section.
    const section = el?.closest('[data-section="trust"]');
    if (section === null || section === undefined) return null;
    return String(
      section.querySelectorAll(`.trust-row[data-state="${rowsIn}"]`).length,
    );
  }
  const verdictOf = /^verdict:(.+)$/u.exec(how)?.[1];
  if (verdictOf !== undefined) {
    const read = ids.map(library);
    if (read.some((c) => c === undefined) || !wholeRow()) return null;
    return read
      .filter((c) => shownVerdict(c!) === verdictOf)
      .length.toLocaleString();
  }
  switch (how) {
    case "text":
      return typeof v === "string" || typeof v === "number" ? String(v) : null;
    case "firstword":
      return typeof v === "string" ? (v.split(" ")[0] ?? "") : null;
    case "restwords":
      return typeof v === "string" ? v.split(" ").slice(1).join(" ") : null;
    case "quoted":
      // report-provenance.ts quoted: a sealed string, as JSON, cut at 120 characters.
      return typeof v === "string"
        ? JSON.stringify(v.length > 120 ? `${v.slice(0, 120)}…` : v)
        : null;
    case "number-en":
      return typeof v === "number" ? v.toLocaleString("en-US") : null;
    case "len-en":
      return Array.isArray(v) ? v.length.toLocaleString("en-US") : null;
    case "number":
      return typeof v === "number" ? v.toLocaleString() : null;
    case "shortdigest":
      return typeof v === "string"
        ? /^[0-9a-f]+$/iu.test(v)
          ? v.length > 12
            ? `${v.slice(0, 12)}…`
            : v
          : JSON.stringify(v.length > 120 ? `${v.slice(0, 120)}…` : v)
        : null;
    case "count":
      // A row's claims, all of them.
      return wholeRow() ? listed.length.toLocaleString() : null;
    case "counted":
      return sameSet(counted()) ? counted().length.toLocaleString() : null;
    case "rows": {
      if (!sameSet(counted())) return null;
      const keys = new Set(
        listed.map((c) =>
          isObj(c)
            ? JSON.stringify([c["contract_ref"], c["requirement_ref"]])
            : "",
        ),
      );
      return keys.size.toLocaleString();
    }
    case "len":
      return Array.isArray(v) ? v.length.toLocaleString() : null;
    default:
      return undefined;
  }
}

/** The legend's visual classes (report-legend.ts WORD_SOURCES). */
const CLASSES = new Set(["core", "pack", "field", "payload", "producer"]);

const convStatusIs =
  (...want: string[]) =>
  (state: unknown): boolean =>
    isObj(state) &&
    Array.isArray(state["criteria"]) &&
    want.includes(
      conversationStatus(state as unknown as Conversation, undefined),
    );

/** The phrases the Outcomes page picks by a state: the pack key's rule over what the state its `data-when` names holds. */
export const REPORT_WHEN: Record<string, (state: unknown) => boolean> = {
  // A conversation's status word, its "why" and its result sentence follow its own status.
  "lines.status.resolved": convStatusIs("resolved"),
  "lines.status.missed": convStatusIs("missed"),
  "lines.status.unverified": convStatusIs("unverified"),
  "lines.status.nothing-applied": convStatusIs("nothing-applied"),
  ...Object.fromEntries(
    ["judged", "unjudged", "none", "withheld", "unavailable"].map((k) => [
      `lines.status.undecided.${k}`,
      convStatusIs("undecided"),
    ]),
  ),
  "lines.why.missed": convStatusIs("missed"),
  "lines.why.unverified": convStatusIs("unverified"),
  "lines.why.undecided": convStatusIs("undecided"),
  "lines.why.undecided.none": convStatusIs("undecided"),
  "lines.why.nothing-applied": convStatusIs("nothing-applied"),
  "lines.why.resolved": convStatusIs("resolved"),
  "lines.why.resolved-out-of-scope.one": convStatusIs("resolved"),
  "lines.why.resolved-out-of-scope.other": convStatusIs("resolved"),
  "lines.sentence.resolved.one": convStatusIs("resolved"),
  "lines.sentence.resolved.other": convStatusIs("resolved"),
  "lines.sentence.missed": convStatusIs("missed"),
  "lines.sentence.unverified": convStatusIs("unverified"),
  "lines.sentence.undecided": convStatusIs("undecided"),
  "lines.sentence.undecided.gaps": convStatusIs("undecided"),
  "lines.sentence.undecided.none": convStatusIs("undecided"),
  "lines.sentence.nothing-applied": convStatusIs("nothing-applied"),
  // A criterion's raw verdict word follows that criterion's verdict.
  ...Object.fromEntries(
    [
      "met",
      "not_met",
      "not_evaluable",
      "not_applicable",
      "out_of_scope",
      "failed",
      "unsupported",
      "no_claim",
    ].map((v) => [
      `lines.pf.verdict.${v}`,
      (state: unknown): boolean => isObj(state) && state["verdict"] === v,
    ]),
  ),
  // The wording note follows where the model's criterion wording comes from.
  "lines.wording-note.sealed": (state) =>
    wordingSources(state).every((x) => x === "sealed") &&
    wordingSources(state).length > 0,
  "lines.wording-note.unstated": (state) =>
    !wordingSources(state).includes("sealed"),
  "lines.wording-note.partly": (state) =>
    wordingSources(state).includes("sealed") &&
    wordingSources(state).some((x) => x !== "sealed"),
  // A rule's kind chip follows the tier its claims state.
  "lines.rules.kind.judged": (state) => state === "judged",
  "lines.rules.kind.recomputed": (state) => state === "recomputed",
};
const wordingSources = (state: unknown): string[] =>
  isObj(state)
    ? Object.values(state).map((c) => (isObj(c) ? String(c["source"]) : ""))
    : [];

export const reportAdapter = (
  inputs?: ReportInputs,
): Adapter<ReportInputs> => ({
  resolve: resolveReport,
  derive: (how, refs, values, el) =>
    deriveReport(how, values, refs, inputs, el),
  // "For checkers": the core's own block (for-checkers.ts), the one the core draws on every other page, checked
  // with the core's words by the one-viewer acceptance test.
  exclude: ['[data-section="for-checkers"]'],
  punctuation: true,
  wrapPh: true,
  valueSrc: "value",
  when: REPORT_WHEN,
  // The report packs' placeholders (contract-report-wording.ts PLACEHOLDER).
  placeholder: /\{([a-zA-Z][a-zA-Z0-9_]*)\}/u,
  // A section 3 word (row, group, report, lane) is shown as its layer wrote it: no default fills its braces.
  literal: (key) => /^(row|group|report|lane)\./u.test(key),
  // A classified node that carries no key and no pointer is the legend's class on a container, not a source.
  container: (el) =>
    CLASSES.has(el.getAttribute("data-src") ?? "") &&
    !el.hasAttribute("data-key") &&
    !el.hasAttribute("data-ptr"),
});
