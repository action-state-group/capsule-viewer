// SPDX-License-Identifier: Apache-2.0
// The reader's ML-DSA keys a bundle was verified with (capsule-viewer#1428), so a copy the bundle carries is verified with
// the same keys wherever it is verified: the page, the receipt API and a presentation module in the runtime, which asks for
// them through EvidenceGraph.candidateKeysOf(context.bundle). Keyed by the bundle object, which every context derived from
// it shares, and held weakly.
import type { VerifiedBundleContextOptions } from "@action-state-group/agent-action-capsule";

type Keys = NonNullable<VerifiedBundleContextOptions["candidateKeys"]>;
const kept = new WeakMap<object, Keys>();

/** The caller's keys as they are now: the verifier keeps its own copy, and so does the map, so a later change of the caller's array reaches neither. */
export function snapshotCandidateKeys(
  keys: VerifiedBundleContextOptions["candidateKeys"],
): Keys | undefined {
  return keys === undefined ? undefined : Object.freeze([...keys]);
}

/** Records the keys a context's bundle was verified with; a bundle that is not an object, or no keys, records nothing. */
export function rememberCandidateKeys(
  bundle: unknown,
  keys: VerifiedBundleContextOptions["candidateKeys"],
): void {
  if (keys !== undefined && typeof bundle === "object" && bundle !== null)
    kept.set(bundle, keys);
}

/** The keys a bundle was verified with, or undefined. */
export function candidateKeysOf(bundle: unknown): Keys | undefined {
  return typeof bundle === "object" && bundle !== null
    ? kept.get(bundle)
    : undefined;
}

/** The options a carried copy is verified with: the parent bundle's keys, when it had any. */
export function memberOptions(parent: unknown): VerifiedBundleContextOptions {
  const candidateKeys = candidateKeysOf(parent);
  return candidateKeys === undefined ? {} : { candidateKeys };
}
