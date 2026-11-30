// SPDX-License-Identifier: Apache-2.0
// The other side's signed agreement an x-deal-v1 keep copy carries (#701):
// the page draws BOTH SIDES SIGNED checked only from its own check of that
// half. The fixtures are real keep copies (tests/testdata/deal-v1/).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildVerifiedBundleContext } from "@action-state-group/agent-action-capsule";
import { checkCounterpartyHalf } from "../src/counterparty-half.js";

type Obj = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any
const load = (name: string): Obj =>
  JSON.parse(
    readFileSync(
      resolve(process.cwd(), "..", "tests", "testdata", "deal-v1", name),
      "utf8",
    ),
  ) as Obj;
const PAID = "buyer-paid/keep-copy.bundle.json";
const HALF = "x-deal-v1-counterparty-half";
const check = async (bundle: Obj) =>
  checkCounterpartyHalf(await buildVerifiedBundleContext(bundle));
const flip = (hex: string): string =>
  (hex[0] === "0" ? "1" : "0") + hex.slice(1);

describe("checkCounterpartyHalf", () => {
  it("passes a copy whose half is signed by the key the deal names and seals the same terms", async () => {
    expect(await check(load(PAID))).toBe("pass");
  });

  it("is null for a copy that carries no half: nothing was checked", async () => {
    const b = load(PAID);
    delete b["extensions"][HALF];
    expect(await check(b)).toBeNull();
  });

  it("fails a half whose record signature was changed", async () => {
    const b = load(PAID);
    const rec = b["extensions"][HALF]["bundle"]["records"][0];
    rec["signature"] = flip(rec["signature"]);
    expect(await check(b)).toBe("fail");
  });

  it("fails a half whose sealed agreement payload was altered", async () => {
    const b = load(PAID);
    const payloads = b["extensions"][HALF]["bundle"]["extensions"][
      "evidencebook/payloads"
    ] as Record<string, string>;
    const [id] = Object.keys(payloads);
    const text = Buffer.from(payloads[id!]!, "base64url").toString("utf8");
    payloads[id!] = Buffer.from(
      text.replace('"role":"seller"', '"role":"buyer!"'),
    ).toString("base64url");
    expect(await check(b)).toBe("fail");
  });

  it("fails when the holder's embedded agreement payload is altered under its signed commitment", async () => {
    const b = load(PAID);
    b["extensions"]["x-deal-v1"]["book"]["agreement"]["payload"]["body"][
      "rows_digest"
    ] = flip(
      b["extensions"]["x-deal-v1"]["book"]["agreement"]["payload"]["body"][
        "rows_digest"
      ],
    );
    expect(await check(b)).toBe("fail");
  });

  it("fails when the holder's embedded agreement record is not the bundle's record", async () => {
    const b = load(PAID);
    b["extensions"]["x-deal-v1"]["book"]["agreement"]["record"]["operator"] =
      "someone-else";
    expect(await check(b)).toBe("fail");
  });

  it("fails a half taken from another deal: its key, terms and record are not the ones this copy saw", async () => {
    const b = load(PAID);
    const other = load("ruled-dispute.bundle.json");
    expect(other["extensions"][HALF]).toBeDefined();
    b["extensions"][HALF] = other["extensions"][HALF];
    expect(await check(b)).toBe("fail");
  });

  it("fails a half that is not a bundle", async () => {
    const b = load(PAID);
    b["extensions"][HALF] = { bundle: { bundle_kind: "nope" } };
    expect(await check(b)).toBe("fail");
  });
});
