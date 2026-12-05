// The provider receipt's trust section (capsule-viewer#832): each check by who ran it. A row says passed or failed
// only for a check this page ran itself (its strict claims, its own verifier's claims); what the node itself recorded
// is reported by the node, never passed; anything else is not checked here. The page's own module env is used (no
// verification given), as a page draws it: capsulectl's report never reaches this module (ts/src/verifier-report.ts).
import { describe, expect, it } from "vitest";
import { standInContext } from "./aacContext.js";
import { loadScript, readBundle, readVerify } from "./receiptScripts.js";

const FIXTURE = "mesh-provider-selected";
const KEY = "3f11aa82ed86b6c08b34322dbdd2dffaf81f890bd243c9bf33c6e66a07b3557b";
const RECEIPT = { ts_url: "https://witness.example/ts", entry_hash: "00", receipt_b64: "AA==", leaf_index: 0, tree_size: 1 };

// The page's strict result: each claim's status by name ("pass", "fail"), and the witness result if any.
function strictOf(claims, witnesses) {
  return { verdict: "VALID", kindOk: true, claims: Object.entries(claims).map(([name, status]) => ({ name, status })), ...(witnesses ? { witnesses } : {}) };
}

async function draw({ edit, claims = { signatures: "pass", checkpoint: "pass" }, witnesses, countersignatures, carrier } = {}) {
  const bundle = structuredClone(readBundle(FIXTURE));
  if (edit) edit(bundle);
  const base = standInContext(bundle, { verify: readVerify(FIXTURE) });
  const context = { ...base, strict: strictOf(claims, witnesses), ...(countersignatures ? { countersignatures } : {}) };
  const lib = loadScript("provider");
  const module = lib.api.createModule("provider", { audience: "keep" });
  expect(await module.canRender(context)).toBe(true);
  const model = await module.buildModel(context);
  const doc = lib.document;
  const host = { L0: doc.createElement("div"), L1: doc.createElement("div"), L2: doc.createElement("div"), depth: "L0" };
  if (carrier) {
    const wrap = doc.createElement("div");
    wrap.setAttribute("data-receipt-carrier", carrier);
    wrap.append(host.L0, host.L1, host.L2);
  }
  module.render(model, host, {});
  const section = host.L0.querySelector('[data-surface="trust"]');
  const row = (key) => section.querySelector(`[data-trust-row="${key}"]`);
  return {
    section,
    row,
    state: (key) => row(key)?.getAttribute("data-check-state") ?? null,
    by: (key) => row(key)?.getAttribute("data-by") ?? null,
    label: (key) => row(key)?.querySelector(".cv-rcpt-proof__label")?.textContent ?? null,
    note: (key) => [...(row(key)?.querySelectorAll(".cv-rcpt-proof__note") ?? [])].map((n) => n.textContent).join(" | "),
  };
}

describe("the provider receipt's trust section (#832)", () => {
  it("a check this page ran and passed is passed, marked as the page's, inside the passed fold", async () => {
    const p = await draw();
    expect(p.state("producer_signatures")).toBe("passed");
    expect(p.by("producer_signatures")).toBe("page");
    expect(p.row("producer_signatures").hasAttribute("data-page-ran")).toBe(true);
    expect(p.label("producer_signatures")).toBe("Each record is signed by this node's key");
    expect(p.state("checkpoint")).toBe("passed");
    expect(p.state("per_record_membership")).toBe("passed");
    expect(p.state("graph_closure")).toBe("passed");
    expect(p.row("producer_signatures").closest('[data-trust-fold="passed"]')).not.toBeNull();
    expect(p.section.querySelector('[data-pill="passed"]').textContent).toBe("✓ 4 passed");
    expect(p.section.querySelector("[data-trust-summary]").textContent).toBe("✓ 4 passed · 2 reported by this node · 1 not checked here");
  });

  it("a check this page ran and failed is failed, first, and not folded", async () => {
    const p = await draw({ claims: { signatures: "fail", checkpoint: "pass" } });
    expect(p.state("producer_signatures")).toBe("failed");
    expect(p.row("producer_signatures").closest("[data-trust-fold]")).toBeNull();
    expect(p.section.querySelector(".cv-rcpt-proof > li").getAttribute("data-trust-row")).toBe("producer_signatures");
    expect(p.section.querySelector("[data-trust-summary]").textContent).toContain("1 failed");
  });

  it("a strict claim with no answer (withheld, or none) is not checked here, never failed", async () => {
    const p = await draw({ claims: { signatures: "withheld" } });
    expect(p.state("producer_signatures")).toBe("not_checked");
    expect(p.state("checkpoint")).toBe("not_checked");
    // Not a bare ○: the reason is on the row's face (Sherlock2 on #832).
    expect(p.note("producer_signatures")).toContain("Not checked here: this page's own check gave no answer for it.");
  });

  it("what the node recorded (its payments, the exchange) is reported by the node, never passed, and never folded as a verifier's", async () => {
    const p = await draw();
    for (const key of ["payments", "exchange"]) {
      expect(p.state(key)).toBe("reported");
      expect(p.by(key)).toBe("producer");
      expect(p.row(key).closest("[data-trust-fold]")).toBeNull();
    }
    expect(p.label("payments")).toBe("The payments were received and settled");
    expect(p.note("payments")).toBe("Reported by this node, not checked here: this page checks no Lightning payment proof.");
    expect(p.label("exchange")).toBe("The model was served as recorded");
    expect(p.section.textContent).not.toContain("your verifier");
  });

  it("the interval check of a producer-selected file is not checked here, with the reason", async () => {
    const p = await draw();
    expect(p.state("interval_coverage")).toBe("not_checked");
    expect(p.note("interval_coverage")).toContain("this node chose which records to put in this file");
  });

  // An absence is a fact, not a check (Steven's u689; u325-3): a line of its own, no row, outside the count.
  it("no witness evidence in this record: a fact line, not a row, and not counted", async () => {
    const p = await draw();
    expect(p.row("witnesses")).toBeNull();
    expect(p.section.querySelector('[data-trust-fact="witnesses"]').textContent).toBe("No witness time stamp");
  });

  it("a witness named but not verified here is told apart from no evidence", async () => {
    const p = await draw({ edit: (b) => { b.checkpoint.witnesses = [RECEIPT]; } });
    expect(p.state("witnesses")).toBe("not_checked");
    expect(p.note("witnesses")).toContain("This file carries a time stamp from https://witness.example/ts, but this page did not check it.");
    expect(p.note("witnesses")).not.toContain("No witness evidence");
  });

  it("a witness receipt the page's strict check passed is passed; one it failed is failed", async () => {
    const edit = (b) => { b.checkpoint.witnesses = [RECEIPT]; };
    const passed = await draw({ edit, witnesses: { status: "pass", receipts: [{ status: "pass" }] } });
    expect(passed.state("witnesses")).toBe("passed");
    const failed = await draw({ edit, witnesses: { status: "fail", receipts: [{ status: "fail" }] } });
    expect(failed.state("witnesses")).toBe("failed");
    expect(failed.note("witnesses")).toContain("The time stamp from https://witness.example/ts did not verify.");
  });

  it("a witness entry the page cannot read is not called no evidence", async () => {
    const p = await draw({ edit: (b) => { b.checkpoint.witnesses = [{ ...RECEIPT, is_stub: true }]; } });
    expect(p.note("witnesses")).toContain("This file carries a witness entry this page cannot read.");
  });

  it("names who made the record by its key, and no one else signed it", async () => {
    const p = await draw();
    const producer = p.section.querySelector("[data-trust-producer]");
    expect(producer.getAttribute("data-trust-producer")).toBe("one");
    expect(producer.textContent).toBe(`Made by this node, signed with its key ${KEY}.`);
    expect(p.row("countersigned")).toBeNull();
    expect(p.section.querySelector('[data-trust-fact="countersigned"]').textContent).toBe("No countersignature");
  });

  it("keys that do not agree are each named, and no row says this node's key", async () => {
    const p = await draw({ edit: (b) => { b.extensions["producer-key/v1"].public_key = "ff".repeat(32); } });
    const producer = p.section.querySelector("[data-trust-producer]");
    expect(producer.getAttribute("data-trust-producer")).toBe("keys");
    expect(producer.textContent).toBe(`Made by the keys its records name: ${KEY}.`);
    expect(p.label("producer_signatures")).toBe("Each record is signed by the key it names");
    // One rule everywhere (Sherlock2 on #832): no line says "this node"; each says the node that made this file.
    expect(p.section.textContent).not.toMatch(/this node/i);
    expect(p.note("payments")).toBe("Reported by the node that made this file, not checked here: this page checks no Lightning payment proof.");
  });

  it("a carried countersignature is said as not checked here", async () => {
    const p = await draw({ countersignatures: [{ status: "verified" }] });
    expect(p.state("countersigned")).toBe("not_checked");
    expect(p.note("countersigned")).toContain("This file carries a countersignature, but this page did not check it.");
  });

  it("a shared copy's section never says you", async () => {
    const p = await draw({ carrier: "page" });
    // The title is "Checks" on every copy (Sherlock2's u672-2).
    expect(p.section.querySelector("h3").textContent).toBe("Checks");
    expect(p.section.textContent).not.toMatch(/\byou\b/i);
  });
});
