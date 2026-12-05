// SPDX-License-Identifier: BSD-3-Clause

// capsule-viewer#801, Contacts: By contact names a contact only by its short
// label, and only when the copy may group it; the static page (the shared
// copy, which carries no bundle) never draws a whole handle: its bytes hold
// one only where the verification section prints a disclosed record as the
// bundle carries it.
// Node environment with the harness's jsdom, as the other packaging tests.

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildPresentation } from "../src/presentation-builder.js";
import {
  openDom,
  runtime,
  usePresentationHarness,
} from "./helpers/presentation-harness.js";
import { sealEvidenceBundle } from "./helpers/sealed-bundle.js";

type Obj = Record<string, unknown>;
const testdata = (...parts: string[]): Obj =>
  JSON.parse(
    readFileSync(resolve(process.cwd(), "test", "testdata", ...parts), "utf8"),
  ) as Obj;

usePresentationHarness();

describe("contacts on a shared copy", () => {
  const MEMBER = "x-airline-support-outcomes";
  const handlesOf = (doc: Obj): string[] =>
    Object.values(
      ((doc[MEMBER] as Obj).subject_history as Obj).conversations as Obj,
    ).map((c) => (c as Obj).customer_handle as string);

  /** The outcome bundle cut to four conversations, carrying `doc`'s slice. */
  function bundleWith(doc: Obj): Obj {
    const source = testdata("outcome-report-bundle.json");
    const resultDoc = ((source.disclosures as Obj).result as Obj)
      .agent_input as Obj;
    const all = resultDoc.claims as Obj[];
    const caseOf = (c: Obj): string => (c.id as string).split("::")[0]!;
    const keep = [...new Set(all.map(caseOf))].slice(0, 4);
    const kept = all.filter((c) => keep.includes(caseOf(c)));
    const buckets: Record<string, string[]> = {
      met: [],
      not_met: [],
      not_evaluable: [],
    };
    for (const c of kept)
      (buckets[c.verdict as string] ??= []).push(c.id as string);
    const block = JSON.parse(
      JSON.stringify((doc[MEMBER] as Obj).subject_history),
    ) as Obj;
    const renamed: Obj = {};
    Object.values(block.conversations as Obj).forEach((v, i) => {
      const entry = { ...(v as Obj) };
      delete entry.follow_up_of;
      renamed[keep[i]!] = entry;
    });
    block.conversations = renamed;
    const aggregate = resultDoc.aggregate as Obj;
    resultDoc.claims = kept;
    resultDoc.aggregate = {
      ...aggregate,
      buckets,
      coverage: {
        ...(aggregate.coverage as Obj),
        evaluated_population: kept.length,
      },
    };
    resultDoc[MEMBER] = { subject_history: block };
    return source;
  }

  for (const [tier, file, groups] of [
    ["shared, salted per share", "result-v0-shared.json", true],
    ["operator", "result-v0-operator.json", false],
  ] as const)
    it(`${tier} handles: the static page draws no whole handle${groups ? "; By contact names its short label" : ", nor its short label"}`, async () => {
      const doc = testdata("subject-history", file);
      const handles = [...new Set(handlesOf(doc))];
      expect(handles.length).toBeGreaterThan(0);
      const { bundle } = await sealEvidenceBundle(bundleWith(doc));
      const built = await buildPresentation(bundle, {
        presentation: "auto",
        audience: "*",
        runtime: { code: runtime },
        format: "static",
      });
      if (built.format !== "static") throw new Error("static expected");
      // The verification section prints each disclosed record as the
      // bundle carries it (`.cv-record-body`), the Result's slice among them:
      // that is the bundle's own content, apart from what the page draws.
      const page = openDom(built.html).window.document;
      const records = [...page.querySelectorAll(".cv-record-body")];
      expect(records.length).toBeGreaterThan(0);
      for (const body of records) body.remove();
      const drawn = page.documentElement.outerHTML;
      for (const handle of handles) {
        expect(drawn.includes(handle), handle).toBe(false);
        const short = `${handle.slice(0, 6)}…${handle.slice(-4)}`;
        expect(drawn.includes(short), short).toBe(groups);
      }
    }, 240_000);
});
