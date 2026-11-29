// SPDX-License-Identifier: Apache-2.0
/**
 * The source marks of the History view (capsule-viewer#533, family 2; the same
 * scheme as go/receipt/receipt_core.js's marks for the x-deal-v0 receipts).
 *
 * The History drawer builds many of its lines as strings (`say` results
 * concatenated, joined, put in templates) and only then hands them to `el()`.
 * While the view draws, a word of the pack, a placeholder and a value read from
 * the model are strings that carry their marks in noncharacters (U+FDD0 to
 * U+FDDA), which survive concatenation; `el()` turns each into the nodes the
 * x-deal-v1 drawer draws (`data-src`, `data-key`, `data-ph`, `data-ptr`,
 * `data-fmt`, `data-derive`, `data-sep`, `data-when`). The marks change no text
 * a reader sees. A model string that holds a mark character is escaped (ESC and
 * the mark's number) before it is drawn and put back when the marks expand, so
 * the text drawn is the text the model holds.
 *
 *   word:         WORD key [PTR ptr] [WHEN state] SEP body WORD_END
 *                 body: literal text and placeholders
 *   placeholder:  PH name SEP value PH_END    value: text, a word or a value
 *   value:        VAL ref SEP fmt-or-"d:"derivation SEP time SEP text VAL_END
 *   list:         LIST sep SEP items LIST_END
 */
import type { HistoryElement } from "./history-view.js";

export const MK = {
  word: "﷐",
  sep: "﷑",
  wordEnd: "﷒",
  ph: "﷓",
  phEnd: "﷔",
  val: "﷕",
  valEnd: "﷖",
  ptr: "﷗",
  list: "﷘",
  listEnd: "﷙",
  when: "﷚",
} as const;
export const ESC = "﷛";
const MARK_CHARS = /[﷐-﷛]/u;

export const hasMarks = (text: string): boolean => MARK_CHARS.test(text);

export const escapeMarks = (text: string): string =>
  text.replace(
    /[﷐-﷛]/gu,
    (c) => ESC + (c.charCodeAt(0) - 0xfdd0).toString(16).toUpperCase(),
  );
export const unescapeMarks = (text: string): string =>
  text.replace(/﷛([0-9A-B])/gu, (_, d: string) =>
    String.fromCharCode(0xfdd0 + parseInt(d, 16)),
  );

/** A source as the check reads it: a reference string (the adapter's grammar). */
export type SourceRef = string;

/** The words a marked string says, with the marks and the names they carry left out. */
export function stripMarks(text: string): string {
  let out = "";
  let i = 0;
  const skipTo = (ch: string, times: number): void => {
    for (let n = 0; n < times; n++) {
      const at = text.indexOf(ch, i);
      i = at < 0 ? text.length : at + 1;
    }
  };
  while (i < text.length) {
    const c = text.charAt(i++);
    if (c === MK.word || c === MK.ph || c === MK.list) skipTo(MK.sep, 1);
    else if (c === MK.val) skipTo(MK.sep, 3);
    else if (
      c === MK.sep ||
      c === MK.wordEnd ||
      c === MK.phEnd ||
      c === MK.valEnd ||
      c === MK.listEnd ||
      c === MK.ptr ||
      c === MK.when
    )
      continue;
    else out += c;
  }
  return unescapeMarks(out);
}

/** A pack word with its placeholders filled, marked as that pack key. */
export function markedWord(
  key: string,
  template: string,
  values: Readonly<Record<string, string>>,
  placeholder: RegExp,
  when?: string,
): string {
  const re = new RegExp(placeholder.source, "gu");
  let last = 0;
  let body = "";
  for (let m = re.exec(template); m !== null; m = re.exec(template)) {
    body += template.slice(last, m.index);
    const name = m[1] as string;
    const v = values[name];
    if (v === undefined)
      throw new Error(`history-view: ${key} needs {${name}}`);
    body += MK.ph + name + MK.sep + v + MK.phEnd;
    last = re.lastIndex;
  }
  body += template.slice(last);
  return (
    MK.word +
    key +
    (when !== undefined ? MK.when + when : "") +
    MK.sep +
    body +
    MK.wordEnd
  );
}

/** A value read from the model: its text, marked with its source and format. */
export function markedValue(
  src: SourceRef,
  fmt: string,
  text: string,
  time = "",
): string {
  return (
    MK.val +
    src +
    MK.sep +
    fmt +
    MK.sep +
    time +
    MK.sep +
    stripMarks(text) +
    MK.valEnd
  );
}

/** A value the view works out from its sources (`srcs`). */
export function markedDerived(
  how: string,
  srcs: readonly SourceRef[],
  text: string,
  time = "",
): string {
  return markedValue(srcs.join(" "), `d:${how}`, text, time);
}

/** Items joined by a punctuation separator the drawer writes. */
export function markedList(items: readonly string[], sep: string): string {
  return MK.list + sep + MK.sep + items.join(sep) + MK.listEnd;
}

/**
 * The element a mark is: `data`, which has no style of its own and which no
 * rule of the view's stylesheet names (`span span{display:block}` in a proof
 * row would make a wrapper span a block, and a mark must change no layout).
 */
export const MARK_TAG = "data";

const node = (
  tag: string,
  attrs: readonly (readonly [string, string])[],
  children: readonly (HistoryElement | string)[],
): HistoryElement => ({ tag, attrs, children });

/** A marked string as the nodes it stands for. */
export function expandMarked(str: string): (HistoryElement | string)[] {
  let pos = 0;
  const readTo = (ch: string): string => {
    const at = str.indexOf(ch, pos);
    const out = at < 0 ? str.slice(pos) : str.slice(pos, at);
    pos = at < 0 ? str.length : at + 1;
    return out;
  };
  const seq = (end: string | null): (HistoryElement | string)[] => {
    const out: (HistoryElement | string)[] = [];
    let text = "";
    const flush = (): void => {
      if (text !== "") {
        out.push(unescapeMarks(text));
        text = "";
      }
    };
    while (pos < str.length) {
      const ch = str.charAt(pos);
      if (ch === end) break;
      if (ch === MK.word) {
        pos++;
        const head = readTo(MK.sep).split(MK.when);
        const kids = seq(MK.wordEnd);
        pos++;
        flush();
        const attrs: [string, string][] = [
          ["data-src", "pack"],
          ["data-key", unescapeMarks(head[0] as string)],
        ];
        if (head.length > 1)
          attrs.push(["data-when", unescapeMarks(head.slice(1).join(MK.when))]);
        out.push(node(MARK_TAG, attrs, kids));
      } else if (ch === MK.ph) {
        pos++;
        const name = readTo(MK.sep);
        const inner = seq(MK.phEnd);
        pos++;
        flush();
        const only = inner.length === 1 ? inner[0] : undefined;
        const asValue =
          only !== undefined &&
          typeof only !== "string" &&
          only.attrs.some(([k]) => k === "data-src") &&
          !only.attrs.some(([k]) => k === "data-ph");
        out.push(
          asValue
            ? node(
                only.tag,
                [...only.attrs, ["data-ph", unescapeMarks(name)]],
                only.children,
              )
            : node(MARK_TAG, [["data-ph", unescapeMarks(name)]], inner),
        );
      } else if (ch === MK.val) {
        pos++;
        const ref = readTo(MK.sep);
        const how = readTo(MK.sep);
        const time = readTo(MK.sep);
        const shown = readTo(MK.valEnd);
        flush();
        const attrs: [string, string][] = [
          ["data-src", "field"],
          ["data-ptr", unescapeMarks(ref)],
        ];
        attrs.push(
          how.startsWith("d:")
            ? ["data-derive", how.slice(2)]
            : ["data-fmt", how],
        );
        if (time !== "") attrs.push(["data-time", unescapeMarks(time)]);
        out.push(node(MARK_TAG, attrs, [unescapeMarks(shown)]));
      } else if (ch === MK.list) {
        pos++;
        const sep = readTo(MK.sep);
        const items = seq(MK.listEnd);
        pos++;
        flush();
        out.push(
          node(
            "span",
            [
              ["data-src", "list"],
              ["data-sep", unescapeMarks(sep)],
            ],
            items,
          ),
        );
      } else if (
        ch === MK.sep ||
        ch === MK.wordEnd ||
        ch === MK.phEnd ||
        ch === MK.valEnd ||
        ch === MK.ptr ||
        ch === MK.listEnd ||
        ch === MK.when
      ) {
        pos++;
      } else {
        text += ch;
        pos++;
      }
    }
    flush();
    return out;
  };
  return seq(null);
}
