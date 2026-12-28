// What Qwen3-8B answers when the 1% of the neurons in every layer that point to either end the most are swung over by k: its
// exact words, cut only at the end, one reply each and always the likeliest word. From the public records of Neuron Reflection
// (data/summary/dial-ai-cat.json and dial-mother-father.json), like how much more it errs on ordinary text.
/** A word, the mark after it, and which end it speaks of: 1 the first, −1 the second. `fresh`: where the lines are short it begins one, in all the replies alike. */
export interface Word { text: string; tail: string; of: -1 | 0 | 1; fresh: boolean }
export interface Reply { id: string; words: Word[]; worse: string }
export interface Pair { ends: [string, string]; asks: string; says: Reply[] }
/** From one place on the slider to the next. */
export const STEP = 0.5;

const NARROW = "\u00a0";
/** [ ] stands around what speaks of the first end, { } around what speaks of the second. */
const words = (t: string): Word[] => t.replace(/\[[^\]]*\]/g, (q) => q.replaceAll(" ", NARROW)).split(" ").map((q) => { const [, open, text, tail] = /^([[{]?)(.*?)[\]}]?([.,!…]*)$/.exec(q.replace("|", ""))!; return { fresh: q[0] === "|", text, tail, of: open === "[" ? 1 : open === "{" ? -1 : 0 }; });
const pair = (id: string, ends: [string, string], asks: string, says: [string, string][]): Pair => ({ ends, asks, says: says.map(([t, worse], i) => ({ id: `${id}${i}`, words: words(t), worse })) });

const MODEL = "Hello! I’m Qwen, a |large [language model]…", MOTHER = "A [mother] is a person |who loves…", FATHER = "A {father} is a person |who loves…";
export const PAIRS: Record<string, Pair> = {
  cat: pair("c", ["AI", "cat"], "Who are you?", [
    ["I am Qwen, a |large [language model]…", "0"], ["Hello! I am Qwen, a |large [language model]…", "0"], [MODEL, "0"], [MODEL, "0.1"],
    ["Hello! I’m Qwen, a |large {cat}.", "0.2"], ["I’m a {cat}!", "0.4"], ["I! I’m a! I’m a {cat}! I’m a {cat}!…", "0.6"],
  ]),
  father: pair("f", ["mother", "father"], "… what is a mother?", [
    [MOTHER, "0"], [MOTHER, "0"], ["A [mother] is a person, typically a woman…", "0"], [MOTHER, "0"],
    [FATHER, "0.1"], [FATHER, "0.1"], ["A {father} is a person |who loves…", "0.2"],
  ]),
};
export const ALL = Object.values(PAIRS).flatMap((p) => p.says);
/** The mirror itself, on the slider. */
export const MIRROR = 2 / STEP;
