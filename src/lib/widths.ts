// How wide a line is in the face of the page's names, in ems, by its own letters (Wix Madefor Display 600, measured).
// It is known before anything is drawn, so a name is as large as its line allows from the first moment.

const LETTERS = " -,.’“”()0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const NAME = [195, 336, 248, 248, 248, 420, 420, 334, 334, 652, 476, 598, 614, 660, 606, 631, 600, 637, 631, 756, 672, 748, 750, 613, 587, 806, 749, 267, 665, 721, 572, 911, 751, 860, 653, 860, 701, 692, 640, 734, 742, 1065, 704, 689, 632, 566, 645, 559, 645, 607, 400, 645, 595, 237, 237, 585, 237, 919, 595, 628, 645, 645, 386, 532, 410, 593, 572, 807, 550, 572, 508];
const ems = (text: string, of: number[], apart: number) => [...text].reduce((sum, c) => sum + (of[LETTERS.indexOf(c)] ?? 620) / 1000 + apart, 0);

/** Names like J-lens and Qwen3.5-2B never break at their hyphen (U+2060 joins). */
export const whole = (text: string) => text.replace(/-(?=\d|lens)/g, "-\u2060");
/** A line never ends on “a” or “the” either. */
export const tied = (text: string) => whole(text).replace(/(^|\s)(an?|the|I) /gi, "$1$2\u00a0");

/** A page's name: how wide it is on one line, and how wide its widest line is where the window is narrow and it stands on two. */
export function nameWidth(text: string): { one: number; em: number; two: boolean } {
  const of = (t: string) => ems(t, NAME, -0.034), one = of(text), words = text.split(" ");
  if (one <= 9.7 || words.length < 2) return { one, em: one, two: false };
  return { one, em: Math.min(...words.slice(1).map((_, i) => Math.max(of(words.slice(0, i + 1).join(" ")), of(words.slice(i + 1).join(" "))))), two: true };
}
