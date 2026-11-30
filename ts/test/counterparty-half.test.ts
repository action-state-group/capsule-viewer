// SPDX-License-Identifier: Apache-2.0
// The other side's signed agreement an x-deal-v1 keep copy carries (#701):
// the page draws BOTH SIDES SIGNED checked only from its own check of that
// half. The fixtures are real keep copies (tests/testdata/deal-v1/).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildVerifiedBundleContext } from "@action-state-group/agent-action-capsule";
import {
  agree,
  checkCounterpartyHalf,
  type HalfAgreement,
} from "../src/counterparty-half.js";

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

// Each comparison on its own: the two agreements are otherwise a matching pair, and one value differs.
describe("agree", () => {
  const A = "a".repeat(64);
  const B = "b".repeat(64);
  const pair = (): [HalfAgreement, HalfAgreement] => [
    {
      capsuleId: "1".repeat(64),
      keyId: A,
      body: { counterparty_key: B, offer: { digest: "o" }, rows_digest: "r" },
      block: { deal_id: "d", seen: "2".repeat(64) },
    },
    {
      capsuleId: "2".repeat(64),
      keyId: B,
      body: { counterparty_key: A, offer: { digest: "o" }, rows_digest: "r" },
      block: { deal_id: "d", seen: null },
    },
  ];
  it("holds for a matching pair", () => {
    expect(agree(...pair())).toBe(true);
  });
  const cases: [string, (m: HalfAgreement, t: HalfAgreement) => void][] = [
    [
      "the holder names another key than the half's signer",
      (m) => (m.body["counterparty_key"] = A),
    ],
    [
      "the half names another key than the holder's signer",
      (_m, t) => (t.body["counterparty_key"] = B),
    ],
    ["the deal differs", (_m, t) => (t.block["deal_id"] = "other")],
    [
      "the offer digest differs",
      (_m, t) => (t.body["offer"] = { digest: "x" }),
    ],
    ["the terms digest differs", (_m, t) => (t.body["rows_digest"] = "x")],
    [
      "the holder saw another record",
      (m) => (m.block["seen"] = "3".repeat(64)),
    ],
    ["the holder saw none", (m) => (m.block["seen"] = null)],
    [
      "the terms are missing on both sides",
      (m, t) => {
        delete m.body["rows_digest"];
        delete t.body["rows_digest"];
      },
    ],
  ];
  for (const [name, edit] of cases)
    it(`fails when ${name}`, () => {
      const [m, t] = pair();
      edit(m, t);
      expect(agree(m, t)).toBe(false);
    });
});

describe("checkCounterpartyHalf, the holder's own side", () => {
  it("fails a copy whose holder agreement record is not validly signed", async () => {
    const b = load(PAID);
    const id =
      b["extensions"]["x-deal-v1"]["book"]["agreement"]["record"]["capsule_id"];
    const rec = b["records"].find((r: Obj) => r["capsule_id"] === id);
    rec["signature"] = flip(rec["signature"]);
    b["extensions"]["x-deal-v1"]["book"]["agreement"]["record"]["signature"] =
      rec["signature"];
    expect(await check(b)).toBe("fail");
  });
});
