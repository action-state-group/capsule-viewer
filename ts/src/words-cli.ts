#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0
// The viewer's words for a host that cannot run the page (capsule-viewer#845): a Python or Go program calls this command
// and prints what it says, so the chat never keeps a second copy of the status table, the counts line or the time form.
//
//   capsule-viewer-words receipt-model BUNDLE.json [--verify REPORT.json] [--audience NAME]
//       prints {"result", "model", "rows"} (receiptModel in receipt.ts) as JSON
//   capsule-viewer-words counts --reader owner|recipient --of N --not-met N --open N [--window]
//       prints the card's counts line (historyCountsLine)
//   capsule-viewer-words time --zone IANA_ZONE --ms EPOCH_MS | --iso RFC3339
//       prints the one fixed time form (plainTime)

import { readFileSync, realpathSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { historyCountsLine } from "./history-view.js";
import { plainTime } from "./plain-time.js";
import { receiptModel } from "./receipt.js";

const USAGE =
  "usage: capsule-viewer-words receipt-model BUNDLE.json [--verify REPORT.json] [--audience NAME]\n" +
  "       capsule-viewer-words counts --reader owner|recipient --of N --not-met N --open N [--window]\n" +
  "       capsule-viewer-words time --zone ZONE (--ms EPOCH_MS | --iso RFC3339)";

function flags(args: readonly string[]): {
  positional: string[];
  named: Map<string, string>;
} {
  const positional: string[] = [];
  const named = new Map<string, string>();
  for (let i = 0; i < args.length; i++) {
    const a = args[i] as string;
    if (!a.startsWith("--")) positional.push(a);
    else if (a === "--window") named.set("window", "1");
    else {
      const v = args[++i];
      if (v === undefined) throw new Error(`${a} needs a value`);
      named.set(a.slice(2), v);
    }
  }
  return { positional, named };
}

const need = (named: Map<string, string>, name: string): string => {
  const v = named.get(name);
  if (v === undefined) throw new Error(`--${name} is required`);
  return v;
};
const count = (named: Map<string, string>, name: string): number => {
  const text = need(named, name);
  if (!/^\d+$/.test(text)) throw new Error(`--${name} is not a count`);
  return Number(text);
};

export async function run(argv: readonly string[]): Promise<string> {
  const [command, ...rest] = argv;
  const { positional, named } = flags(rest);
  if (command === "receipt-model") {
    const path = positional[0];
    if (path === undefined || positional.length !== 1)
      throw new Error("receipt-model takes one BUNDLE.json");
    const verify = named.get("verify");
    const out = await receiptModel(readFileSync(path, "utf8"), {
      audience: named.get("audience") ?? "keep",
      ...(verify !== undefined && {
        verifierReport: JSON.parse(readFileSync(verify, "utf8")) as unknown,
      }),
    });
    return JSON.stringify(out);
  }
  if (command === "counts") {
    const reader = need(named, "reader");
    if (reader !== "owner" && reader !== "recipient")
      throw new Error("--reader is owner or recipient");
    return historyCountsLine(
      {
        of: count(named, "of"),
        didNotHold: count(named, "not-met"),
        undecided: count(named, "open"),
      },
      reader,
      named.has("window"),
    );
  }
  if (command === "time") {
    const iso = named.get("iso");
    // An RFC 3339 time names its offset (Z or +hh:mm); one without is read in no zone, never the machine's.
    if (iso !== undefined && !/(?:[Zz]|[+-]\d{2}:?\d{2})$/.test(iso))
      throw new Error("--iso needs an offset (Z or +hh:mm)");
    const ms = iso !== undefined ? Date.parse(iso) : Number(need(named, "ms"));
    if (iso === undefined && !/^-?\d+$/.test(need(named, "ms")))
      throw new Error("--ms is not a number");
    return plainTime(ms, need(named, "zone"));
  }
  throw new Error(USAGE);
}

// Run as a command (also through the symlink npm makes for a bin), never when imported by a test.
const entry = process.argv[1];
if (
  entry !== undefined &&
  import.meta.url === pathToFileURL(realpathSync(entry)).href
) {
  run(process.argv.slice(2)).then(
    (text) => process.stdout.write(`${text}\n`),
    (error: unknown) => {
      process.stderr.write(
        `capsule-viewer-words: ${error instanceof Error ? error.message : String(error)}\n`,
      );
      process.exit(2);
    },
  );
}
