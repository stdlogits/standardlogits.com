// The tokenizer of Qwen3.5, run in the browser: a text is cut where its pattern says, and in each stretch the pair of
// pieces that was learnt first is joined, again and again, until no pair is left that it knows.

import data from "./data.json";

export interface Token {
  id: number;
  /** Where its bytes begin and end in the text. */
  from: number; to: number;
  /** How many pieces its stretch of the text was cut into. */
  of: number;
}

const COUNT = 247587, SIZE = 1 << 19;
const W = "\\p{White_Space}", L = "\\p{L}", M = "\\p{M}", N = "\\p{N}";
const STRETCH = new RegExp(`'(?:[sSſtTmMdD]|[rR][eE]|[vV][eE]|[lL][lL])|[^\\r\\n${L}${N}]?[${L}${M}]+|${N}| ?[^${W}${L}${M}${N}]+[\\r\\n]*|${W}*[\\r\\n]+|${W}+(?!\\P{White_Space})|${W}+`, "gu");
/** Whole signs that are never cut, such as the ones round a model's thinking. Their numbers come after all others. */
const ADDED = new RegExp(`(${data.added.map((s) => s.replace(/[|\\/]/g, "\\$&")).join("|")})`), FIRST = 248044;
/** The number of each single byte: the printable ones come first. */
const BYTE = (() => {
  const shown = (b: number) => (b > 32 && b < 127) || (b > 160 && b !== 173), order = [...Array(256).keys()], out = new Uint16Array(256);
  [...order.filter(shown), ...order.filter((b) => !shown(b))].forEach((b, i) => { out[b] = i; });
  return out;
})();
const slot = (a: number, b: number) => (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca6b)) >>> 13;

export function tokenizer(bytes: Uint8Array) {
  // Join number r is the pair A[r], B[r]; they lie low byte first in six planes. It makes the token ID[r].
  const plane = (i: number, r: number) => bytes[i * COUNT + r], A = new Int32Array(COUNT), B = new Int32Array(COUNT), ID = new Int32Array(COUNT), table = new Int32Array(SIZE).fill(-1);
  for (let r = 0, k = 0; r < COUNT; r += 1) {
    A[r] = plane(0, r) | (plane(1, r) << 8) | (plane(2, r) << 16); B[r] = plane(3, r) | (plane(4, r) << 8) | (plane(5, r) << 16);
    if (r >= (data.offsets[k + 1]?.[0] ?? Infinity)) k += 1;
    ID[r] = r + data.offsets[k][1];
    let i = slot(A[r], B[r]); while (table[i] >= 0) i = (i + 1) & (SIZE - 1);
    table[i] = r;
  }
  const rank = (a: number, b: number) => { let i = slot(a, b); for (; table[i] >= 0; i = (i + 1) & (SIZE - 1)) if (A[table[i]] === a && B[table[i]] === b) return table[i]; return COUNT; };

  const known = new Map<string, { id: number; bytes: number }[]>(), encoder = new TextEncoder();
  const join = (stretch: string) => {
    let out = known.get(stretch);
    if (out) return out;
    out = [...encoder.encode(stretch)].map((b) => ({ id: BYTE[b], bytes: 1 }));
    const ranks = out.slice(1).map((p, i) => rank(out![i].id, p.id));
    for (;;) {
      let at = -1, best = COUNT;
      for (let i = 0; i < ranks.length; i += 1) if (ranks[i] < best) { best = ranks[i]; at = i; }
      if (at < 0) break;
      out.splice(at, 2, { id: ID[best], bytes: out[at].bytes + out[at + 1].bytes }); ranks.splice(at, 1);
      if (at > 0) ranks[at - 1] = rank(out[at - 1].id, out[at].id);
      if (at < ranks.length) ranks[at] = rank(out[at].id, out[at + 1].id);
    }
    if (known.size > 5000) known.clear();
    known.set(stretch, out);
    return out;
  };
  return (text: string): Token[] => {
    let at = 0;
    return text.split(ADDED).flatMap((part, i) => {
      if (i % 2) return [{ id: FIRST + data.added.indexOf(part), from: at, to: (at += part.length), of: 1 }];
      return (part.normalize("NFC").match(STRETCH) ?? []).flatMap((s) => { const p = join(s); return p.map((t) => ({ id: t.id, from: at, to: (at += t.bytes), of: p.length })); });
    });
  };
}
