// SPDX-License-Identifier: BSD-3-Clause
// capsule-viewer#791: a claim that cites a `case_bundle` record sealed with
// `payloads: "none"` was judged on conversation text this copy does not
// carry: the case bundle holds the records' headers and Capsules only
// (evidencebook report/caseset.go `CaseBundleStatement`). Sherlock2's
// condition on that default (rule R13, withheld is shown as withheld): the
// judged rows say so.
//
// `markCaseTextWithheld` reads each claim once, where the Result root is
// built; the renderers (the claims table, the contract-report layouts) ask
// `caseTextWithheld` and draw `caseTextNote`, so no renderer needs the
// Result to answer. Only a disclosed header whose `statement.payloads` is
// "none" counts: an unreadable header or statement asserts nothing.
import type {
  ResultClaim,
  ResultRoot,
} from "@action-state-group/agent-action-capsule";

export const CASE_TEXT_WITHHELD_NOTE =
  "The conversation text this claim was judged on is not in this copy: the case bundle it cites carries headers only.";

const withheld = new WeakSet<ResultClaim>();

function object(value: unknown): Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

export function markCaseTextWithheld(result: ResultRoot): ResultRoot {
  for (const claim of result.claims) {
    const none = claim.evidence.some((ref) => {
      const record = result.records.get(ref.digest);
      if (record === undefined || record.agentInput.state !== "disclosed")
        return false;
      const header = object(record.agentInput.payload);
      return (
        header.record_type === "case_bundle" &&
        object(header.statement).payloads === "none"
      );
    });
    if (none) withheld.add(claim);
  }
  return result;
}

export function caseTextWithheld(claim: ResultClaim | undefined): boolean {
  return claim !== undefined && withheld.has(claim);
}

/** The note, or undefined when no given claim was judged on withheld text. */
export function caseTextNote(
  ...claims: readonly (ResultClaim | undefined)[]
): HTMLElement | undefined {
  if (!claims.some(caseTextWithheld)) return undefined;
  const note = document.createElement("p");
  note.className = "small";
  note.dataset.caseTextWithheld = "true";
  note.textContent = CASE_TEXT_WITHHELD_NOTE;
  return note;
}
