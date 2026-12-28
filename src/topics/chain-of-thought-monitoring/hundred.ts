// What the pages that count a hundred of something share: the number over them, which of them it means, and what is missing or false as an empty place.

import type { Frame } from "../../engine/frame";
import { hash, lerp, lin, smooth } from "../../engine/maths";
import { measure } from "../../engine/measure";
import type { Play } from "../../engine/play";

/** How high the number's line is, with the room under it. */
export const headed = (s: Play) => s.text * 1.55;
/** A number and out of how many, from the left edge x; y is the middle of the number. Says how wide it is. */
export function tally(f: Frame, s: Play, key: string, n: number, x: number, y: number, a: number) {
  const big = s.text, wide = measure(String(n), big, 600, true), gap = big * 0.24;
  f.word(`${key}n`, String(n), x, y, { size: big, weight: 600, align: -1, tone: "ink", display: true, a });
  f.word(`${key}of`, "of 100", x + wide + gap, y + (big - s.big) * 0.35, { size: s.big, weight: 500, align: -1, tone: "ink2", a });
  return wide + gap + measure("of 100", s.big);
}
/** One of several things that stand in the same place: it comes when the one before has gone. */
export const turn = (s: Play, key: string, on: boolean, secs = 0.45) => smooth((s.to(key, on ? 1 : 0, secs) - 0.5) / 0.5);
/** Which of the hundred come first: always the same order, so that a higher number only adds to a lower one. `last` comes last. */
export function order(salt: number, last = -1) {
  const all = Array.from({ length: 100 }, (_, k) => k).filter((k) => k !== last).sort((a, b) => hash(a * 7 + salt) - hash(b * 7 + salt)), rank = new Array<number>(100);
  all.forEach((k, r) => { rank[k] = r; }); if (last >= 0) rank[last] = 99;
  return rank;
}

