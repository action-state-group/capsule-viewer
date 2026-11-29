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

export const historyAdapter = (): Adapter<HistoryInputs> => ({
  resolve: resolveHistory,
  punctuation: true,
});
