// SPDX-License-Identifier: BSD-3-Clause
/**
 * What the contract report brings to the anti-hardcode check (capsule-viewer#533, family 3;
 * receipt-view-model.md section 5): where its sources resolve and the derivations its values name. The
 * traversal is receipt-anti-hardcode.ts's `check`, imported and not edited here.
 *
 * Sources: `bundle:/<pointer>` into the sealed bundle the page was drawn from; `words:<id|sha256|base.id|
 * base.sha256>` the wording layers the page was given (the same `Words` the card drew with, recomputed here).
 */
import type { Words } from "../../src/contract-report-wording.js";
import { pointer, type Adapter } from "./receipt-anti-hardcode.js";

export type ReportInputs = { bundle: unknown; words: Words };

const isObj = (v: unknown): v is Record<string, unknown> =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export function resolveReport(ref: string, inputs: ReportInputs): unknown {
  const colon = ref.indexOf(":");
  const scheme = ref.slice(0, colon);
  const rest = ref.slice(colon + 1);
  if (scheme === "bundle") return pointer(inputs.bundle, rest);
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
): string | null | undefined {
  const v = values[0];
  switch (how) {
    case "text":
      return typeof v === "string" || typeof v === "number" ? String(v) : null;
    case "count":
      return typeof v === "number" ? v.toLocaleString() : null;
    case "len":
      return Array.isArray(v) ? v.length.toLocaleString() : null;
    default:
      return undefined;
  }
}

/** The legend's visual classes (report-legend.ts WORD_SOURCES). */
const CLASSES = new Set(["core", "pack", "field", "payload", "producer"]);

export const reportAdapter = (): Adapter<ReportInputs> => ({
  resolve: resolveReport,
  derive: (how, _refs, values) => deriveReport(how, values),
  punctuation: true,
  wrapPh: true,
  valueSrc: "value",
  // A classified node that carries no key and no pointer is the legend's class on a container, not a source.
  container: (el) =>
    CLASSES.has(el.getAttribute("data-src") ?? "") &&
    !el.hasAttribute("data-key") &&
    !el.hasAttribute("data-ptr"),
});
