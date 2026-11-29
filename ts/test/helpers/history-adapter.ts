// SPDX-License-Identifier: Apache-2.0
/**
 * What the History view brings to the anti-hardcode check (capsule-viewer#533,
 * receipt-view-model.md section 5): the pack's words (the view's pack and the
 * dealing pack it shares with the receipt), where a source resolves, and the
 * derivations its values name. The traversal is receipt-anti-hardcode.ts's
 * `check`, imported and not edited.
 *
 * A source is `input:/<pointer>`: the view's input as the case holds it.
 */
import { DEALING_WORDING } from "../../src/dealing-wording.js";
import { HISTORY_VIEW_WORDING } from "../../src/history-view.js";
import { pointer, type Adapter } from "./receipt-anti-hardcode.js";

export type HistoryInputs = { input: unknown };

/** The view's words and the dealing pack's, which share no key (asserted by the test). */
export const HISTORY_WORDS: Record<string, string> = {
  ...DEALING_WORDING.entries,
  ...HISTORY_VIEW_WORDING.entries,
};

export function resolveHistory(ref: string, inputs: HistoryInputs): unknown {
  const colon = ref.indexOf(":");
  if (colon < 0 || ref.slice(0, colon) !== "input") return undefined;
  return pointer(inputs.input, ref.slice(colon + 1));
}

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];
const two = (n: number): string => String(n).padStart(2, "0");

/** The instant a source holds: an RFC 3339 time or a YYYY-MM-DD date. */
const instant = (v: unknown): Date | undefined => {
  if (typeof v !== "string") return undefined;
  const d = new Date(/^\d{4}-\d{2}-\d{2}$/u.test(v) ? `${v}T00:00:00Z` : v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};
const dayText = (d: Date): string =>
  `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${d.getUTCFullYear()}`;
const clock = (d: Date): string =>
  `${two(d.getUTCHours())}:${two(d.getUTCMinutes())} UTC`;

/** What a derivation names says about its sources' values (recomputed here, never read off the page). */
export function deriveHistory(
  how: string,
  values: unknown[],
  el?: Element,
): string | null | undefined {
  const v = values[0];
  switch (how) {
    case "date": {
      const d = instant(v);
      return d === undefined ? null : dayText(d);
    }
    case "minute": {
      const d = instant(v);
      return d === undefined ? null : `${dayText(d)}, ${clock(d)}`;
    }
    case "shortminute": {
      const d = instant(v);
      return d === undefined
        ? null
        : `${MONTHS[d.getUTCMonth()]} ${d.getUTCDate()}, ${clock(d)}`;
    }
    case "text":
      return typeof v === "string" || typeof v === "number" ? String(v) : null;
    case "short12":
      return typeof v === "string" ? v.slice(0, 12) : null;
    case "len":
      return Array.isArray(v) ? String(v.length) : null;
    case "outcomes": {
      // The rows' outcome words, counted in the order they first appear.
      if (!Array.isArray(v)) return null;
      const counts = new Map<string, number>();
      for (const row of v) {
        const w = (row as { outcome?: unknown } | null)?.outcome;
        if (typeof w !== "string") return null;
        counts.set(w, (counts.get(w) ?? 0) + 1);
      }
      return [...counts].map(([w, n]) => `${n} ${w}`).join(", ");
    }
    case "none":
      return "0";
    case "pillrows": {
      // The pill counts the trust rows drawn in its own state.
      const state = el?.closest("li")?.getAttribute("data-state");
      const rows = el
        ?.closest("section")
        ?.querySelectorAll(".cvh-trust-rows > li");
      if (state === null || state === undefined || rows === undefined)
        return null;
      return String(
        Array.from(rows).filter((r) => r.getAttribute("data-state") === state)
          .length,
      );
    }
    default: {
      // How many rows have a slot that passed; the signed slot counts only where the page's own check passed.
      const m = /^slotpass:(\w+)$/u.exec(how);
      if (m === null) return undefined;
      const rows = values[0];
      if (!Array.isArray(rows)) return null;
      if (m[1] === "both_sides_signed") {
        const checks = values[1];
        const pass =
          Array.isArray(checks) &&
          checks.some(
            (c) =>
              (c as { id?: unknown; status?: unknown }).id ===
                "both_sides_signed" &&
              (c as { status?: unknown }).status === "pass",
          );
        if (!pass) return "0";
      }
      return String(
        rows.filter(
          (r) =>
            (r as Record<string, { state?: unknown } | undefined>)[m[1]!]
              ?.state === "passed",
        ).length,
      );
    }
  }
}

export const historyAdapter = (): Adapter<HistoryInputs> => ({
  resolve: resolveHistory,
  derive: (how, _refs, values, el) => deriveHistory(how, values, el),
  punctuation: true,
});
