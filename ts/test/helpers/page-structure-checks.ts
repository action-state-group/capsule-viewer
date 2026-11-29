// SPDX-License-Identifier: Apache-2.0
/**
 * The structure, word and data checks of capsule-viewer#556 (V2, V5, V6, V7,
 * V9, V10, V11, V12), as pure functions over a `PageSnapshot` read from a
 * complete emitted page (every layer, the runtime run, helpers/one-viewer-pages.ts).
 * L0-only golden HTML cannot show V2 (rows the runtime opens) or V11
 * (verification offline), so these never read a golden.
 *
 * The redesign's markup is emitted by the template PRs; the checks read this
 * contract, wording-free, so a template that follows it is checked and one
 * that does not is reported:
 *
 *   [data-section="trust"]        the "How you can trust this ..." section;
 *                                 everything before it in document order is
 *                                 "above the trust section" (V5). Until a
 *                                 template emits it, the first heading whose
 *                                 text starts "How you can trust this" is it.
 *   [data-row]                    a row; a `details` inside one is its level (V2).
 *   [data-badge=<id>][data-state] a badge and its state;
 *   [data-trust-row=<id>][data-state][data-by]
 *                                 the trust row it names (V6), and who ran the
 *                                 check: "page", or the verifier's name (V12).
 *                                 Both come from one checks list.
 *   [data-headline][data-outcome] the verdict headline and its outcome (V7).
 *   [data-headline-count]         the headline count, a number (V9); each row
 *                                 counted is a `[data-row]`, and a sample or
 *                                 operator-made row is `[data-sample]` and
 *                                 says "not counted".
 *
 * A violation is an id string; an empty list passes. A check whose selector
 * matches nothing on a page reports nothing for it, and `applies` says so,
 * so the test can tell "passed" from "had nothing to check".
 */

export type State = "passed" | "reported" | "not-checked" | "failed";

export interface PageSnapshot {
  /** The file as written (the embedded bundle included), for V10. */
  readonly fileBytes: string;
  /**
   * Every `details`: how many `details` enclose it (itself included), and,
   * when it sits in a row, how many of those are inside the row (the row
   * itself, if it is a `details`, included).
   */
  readonly details: readonly {
    level: number;
    rowLevel: number | null;
    label: string;
  }[];
  /** Text before the trust section, in document order, scripts and styles left out; null: no trust section. */
  readonly aboveTrust: string | null;
  readonly badges: readonly { id: string; state: string }[];
  readonly trustRows: readonly {
    id: string;
    state: string;
    by: string | null;
  }[];
  readonly headline: { text: string; outcome: string | null } | null;
  /** The headline count, or null when the page has none. */
  readonly headlineCount: number | null;
  /** `[data-row]` elements not marked sample. */
  readonly countedRows: number;
  readonly sampleRows: readonly { text: string }[];
  /** The page's whole visible text, for the "never" words. */
  readonly text: string;
  /** The core's page-run list and capsulectl's list (ul[data-checks]). */
  readonly pageRan: readonly string[];
  readonly verifierRan: readonly { id: string; status: string }[];
  /** `src`/`href` values that point off the page. */
  readonly remoteRefs: readonly string[];
  /** Requests the page made (anything but file:, data:, blob:). */
  readonly requests: readonly string[];
}

/** The page-side reader, as a function body for `page.evaluate`. */
export function readSnapshot(): Omit<PageSnapshot, "fileBytes" | "requests"> {
  const q = <T extends Element>(s: string): T[] =>
    Array.from(document.querySelectorAll<T>(s));
  const clean = (s: string | null | undefined): string =>
    (s ?? "").replace(/\s+/gu, " ").trim();
  const trustStart = ((): Element | null => {
    const marked = document.querySelector('[data-section="trust"]');
    if (marked !== null) return marked;
    return (
      q("h1, h2, h3, h4, h5, h6, summary, legend").find((e) =>
        /^how you can trust this\b/iu.test(clean(e.textContent)),
      ) ?? null
    );
  })();
  const textBefore = (stop: Element): string => {
    const out: string[] = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
      const el = n.parentElement;
      if (el === null || el.closest("script, style, template") !== null)
        continue;
      // Stop at the first text node at or after the section's start.
      if (
        stop.contains(n) ||
        (stop.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) !==
          0
      )
        break;
      out.push(n.textContent ?? "");
    }
    return clean(out.join(" "));
  };
  const visible = ((): string => {
    const out: string[] = [];
    const walker = document.createTreeWalker(
      document.body,
      NodeFilter.SHOW_TEXT,
    );
    for (let n = walker.nextNode(); n !== null; n = walker.nextNode()) {
      const el = n.parentElement;
      if (el !== null && el.closest("script, style, template") === null)
        out.push(n.textContent ?? "");
    }
    return clean(out.join(" "));
  })();
  const names = (which: string): string[] =>
    q<HTMLElement>(`ul[data-checks="${which}"] > li`).map(
      (li) => li.dataset.check ?? "",
    );
  const head = document.querySelector<HTMLElement>("[data-headline]");
  const count = document.querySelector<HTMLElement>("[data-headline-count]");
  const countText = clean(count?.dataset.headlineCount ?? count?.textContent);
  return {
    details: q<HTMLDetailsElement>("details").map((d) => {
      let level = 1;
      for (
        let p = d.parentElement?.closest("details") ?? null;
        p !== null;
        p = p.parentElement?.closest("details") ?? null
      )
        level++;
      const row = d.closest("[data-row]");
      let rowLevel: number | null = null;
      if (row !== null) {
        rowLevel = 0;
        for (
          let p: Element | null = d;
          p !== null;
          p = p.parentElement?.closest("details") ?? null
        ) {
          if (row.contains(p) || row === p) rowLevel++;
          else break;
        }
      }
      return {
        level,
        rowLevel,
        label: clean(d.querySelector("summary")?.textContent).slice(0, 60),
      };
    }),
    aboveTrust: trustStart === null ? null : textBefore(trustStart),
    badges: q<HTMLElement>("[data-badge]").map((e) => ({
      id: e.dataset.badge ?? "",
      state: e.dataset.state ?? "",
    })),
    trustRows: q<HTMLElement>("[data-trust-row]").map((e) => ({
      id: e.dataset.trustRow ?? "",
      state: e.dataset.state ?? "",
      by: e.dataset.by ?? null,
    })),
    headline:
      head === null
        ? null
        : {
            text: clean(head.textContent),
            outcome: head.dataset.outcome ?? null,
          },
    headlineCount: /^\d+$/u.test(countText) ? Number(countText) : null,
    countedRows: q("[data-row]:not([data-sample])").length,
    sampleRows: q("[data-row][data-sample]").map((e) => ({
      text: clean(e.textContent),
    })),
    text: visible,
    pageRan: names("page"),
    verifierRan: q<HTMLElement>('ul[data-checks="capsulectl"] > li').map(
      (li) => ({
        id: (li.dataset.check ?? "").replace(/^capsulectl-/u, ""),
        status: li.dataset.checkStatus ?? "",
      }),
    ),
    remoteRefs: q<HTMLElement>("[src], [href]")
      .map((e) => e.getAttribute("src") ?? e.getAttribute("href") ?? "")
      .filter((u) => /^(?:[a-z][a-z0-9+.-]*:)?\/\//iu.test(u)),
  };
}

type Check = (s: PageSnapshot) => string[];

/** V2: a row opens one level (its own `details`, nothing nested in it); no `details` is more than 2 deep anywhere. */
export const v2Details: Check = (s) =>
  s.details.flatMap((d) => [
    ...(d.rowLevel !== null && d.rowLevel > 1
      ? [`V2:row details at level ${d.rowLevel} (${d.label})`]
      : []),
    ...(d.level > 2 ? [`V2:details at level ${d.level} (${d.label})`] : []),
  ]);

/** Tool names and record-kind tokens no reader should meet above the trust section. */
const TOOL_NAMES =
  /\b(?:capsulectl|agent-action-capsule|capsule-viewer|evidencebook|aac)\b/iu;
const RECORD_KINDS =
  /\b(?:x-(?:deal|history|exchange|mesh)[a-z0-9-]*(?:\/v\d+)?|deal_step|producer_claim|agent_input|record_type|capsule_id|epistemic_type|bundle_kind)\b/u;

/** V5: above the trust section, no tool name, 16+ hex run, `#<number>`, or record-kind token. */
export const v5AboveTrust: Check = (s) => {
  if (s.aboveTrust === null) return [];
  const out: string[] = [];
  const text = s.aboveTrust;
  const tool = TOOL_NAMES.exec(text);
  if (tool !== null)
    out.push(`V5:tool name "${tool[0]}" above the trust section`);
  const hex = /\b[0-9a-f]{16,}\b/iu.exec(text);
  if (hex !== null)
    out.push(`V5:hex run "${hex[0].slice(0, 20)}" above the trust section`);
  const num = /#\d+/u.exec(text);
  if (num !== null) out.push(`V5:"${num[0]}" above the trust section`);
  const kind = RECORD_KINDS.exec(text);
  if (kind !== null)
    out.push(`V5:record-kind token "${kind[0]}" above the trust section`);
  return out;
};

/** V6: each badge's state is its trust row's, both read from the one list. */
export const v6Badges: Check = (s) =>
  s.badges.flatMap((b) => {
    const row = s.trustRows.find((r) => r.id === b.id);
    if (row === undefined) return [`V6:badge ${b.id} has no trust row`];
    return row.state === b.state
      ? []
      : [`V6:badge ${b.id} is ${b.state}, its trust row is ${row.state}`];
  });

/** The issue's "never" words (#556, Words). Each is checked over the page's text. */
const NEVER: readonly [string, RegExp][] = [
  ["Second signature", /\bsecond signature\b/iu],
  ["Seller's copy matches", /\bseller['’]s copy matches\b/iu],
  [
    "proves it existed before any dispute",
    /\bproves it existed before any dispute\b/iu,
  ],
];

/** V7: the "never" words are absent; "Sold" never heads a ruled deal; "Agreement: started" never heads a page. */
export const v7Words: Check = (s) => {
  const out = NEVER.filter(([, re]) => re.test(s.text)).map(
    ([name]) => `V7:"${name}"`,
  );
  if (s.headline !== null) {
    if (/\bagreement:\s*started\b/iu.test(s.headline.text))
      out.push('V7:"Agreement: started" as the headline');
    if (
      /\bsold\b/iu.test(s.headline.text) &&
      (/\bruled\b/iu.test(s.headline.text) ||
        /\bruled\b/iu.test(s.headline.outcome ?? ""))
    )
      out.push('V7:"Sold" beside a ruled deal');
  }
  return out;
};

/** V9: the headline count is the non-sample rows; a sample row says "not counted". */
export const v9Counts: Check = (s) => {
  const out: string[] = [];
  if (s.headlineCount !== null && s.headlineCount !== s.countedRows)
    out.push(
      `V9:headline count ${s.headlineCount}, ${s.countedRows} non-sample rows`,
    );
  for (const row of s.sampleRows)
    if (!/\bnot counted\b/iu.test(row.text))
      out.push(
        `V9:sample row without "not counted" (${row.text.slice(0, 40)})`,
      );
  return out;
};

/** The bytes as a reader recovers them: JSON `\\u` escapes and HTML entities decoded. */
export function decodedBytes(bytes: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: "\u00a0",
  };
  return bytes
    .replace(/\\u([0-9a-fA-F]{4})/gu, (_, h: string) =>
      String.fromCharCode(parseInt(h, 16)),
    )
    .replace(/&#x([0-9a-fA-F]+);/gu, (_, h: string) =>
      String.fromCodePoint(parseInt(h, 16)),
    )
    .replace(/&#(\d+);/gu, (_, d: string) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gu, (m, n: string) => named[n] ?? m);
}

/**
 * V10: none of a shared copy's withheld strings is in the file's bytes, raw
 * or decoded (a name written as a JSON escape or an entity is still there).
 */
export function v10Withheld(
  s: PageSnapshot,
  withheld: readonly string[],
): string[] {
  const decoded = decodedBytes(s.fileBytes);
  return withheld
    .filter((w) => w !== "" && (s.fileBytes.includes(w) || decoded.includes(w)))
    .map((w) => `V10:withheld "${w.slice(0, 40)}" is in the page's bytes`);
}

/** The contract itself: a malformed marker is a violation, so a check cannot pass over broken markup. */
const STATES = new Set(["passed", "reported", "not-checked", "failed"]);
export const vContract: Check = (s) => {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const r of s.trustRows) {
    if (seen.has(r.id)) out.push(`C:duplicate trust row ${r.id}`);
    seen.add(r.id);
    if (!STATES.has(r.state))
      out.push(`C:trust row ${r.id} state "${r.state}"`);
  }
  for (const b of s.badges)
    if (!STATES.has(b.state)) out.push(`C:badge ${b.id} state "${b.state}"`);
  return out;
};

/**
 * V11: opened from file:// with the network blocked, the page asks for
 * nothing and points at nothing remote. That the offline page draws the same
 * check list as online is the acceptance test's point 3, which owns it.
 */
export const v11Offline: Check = (s) => [
  ...s.requests.map((r) => `V11:request ${r}`),
  ...s.remoteRefs.map((r) => `V11:remote reference ${r}`),
];

/** V12: a row shown passed was run by this page (in its page list) or names its verifier, which ran it. */
export const v12Verifier: Check = (s) =>
  s.trustRows
    .filter((r) => r.state === "passed")
    .flatMap((r) => {
      if (r.by === "page")
        return s.pageRan.includes(r.id)
          ? []
          : [`V12:${r.id} passed "by the page", which did not run it`];
      if (r.by === null || r.by === "")
        return [`V12:${r.id} passed with no one named as having run it`];
      // The verifier's own answer decides: a row it reports withheld or failed is not passed.
      const answer = s.verifierRan.find((v) => v.id === r.id);
      return answer?.status === "pass"
        ? []
        : [
            `V12:${r.id} passed by ${r.by}, whose answer is ${answer?.status ?? "absent"}`,
          ];
    });

export const ALL_CHECKS: Record<string, Check> = {
  C: vContract,
  V2: v2Details,
  V5: v5AboveTrust,
  V6: v6Badges,
  V7: v7Words,
  V9: v9Counts,
  V11: v11Offline,
  V12: v12Verifier,
};

/** Whether a check had anything to look at on this page (so "passed" is not vacuous). */
export function applies(id: string, s: PageSnapshot): boolean {
  switch (id) {
    case "C":
      return true;
    case "V2":
      return s.details.length > 0;
    case "V5":
      return s.aboveTrust !== null;
    case "V6":
      return s.badges.length > 0;
    case "V7":
      return s.text !== "";
    case "V9":
      return s.headlineCount !== null || s.sampleRows.length > 0;
    case "V11":
      return true;
    case "V12":
      return s.trustRows.some((r) => r.state === "passed");
    default:
      return false;
  }
}
