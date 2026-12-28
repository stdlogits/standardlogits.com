// Makes src/topics/daughter/daughter.json: what each of Daughter's 256 neurons fires for, and which of them fire at each
// character of a few verses it wrote.
//   node scripts/data/daughter.mjs <folder with the model> <neurons.json> <glossary.json>
// The model is huggingface.co/Sauers/daughter-eim1 (config.json, model.safetensors). The other two files are in
// stdlogits/neuron-lens.com, src/daughter; the labels in them are huggingface.co/datasets/stdlogits/neuron-lens-daughter's (CC BY 4.0).
//   node scripts/data/daughter.mjs <folder with the model> answer <line> <seed> <heat> <how many>   has it answer a line
//   node scripts/data/daughter.mjs <folder with the model> write <seed> <heat> <how many>      has it write verses to choose from
import { readFileSync, writeFileSync } from "node:fs";

/** Verses that it wrote, sampled at temperatures from 0.5 to 0.85, and what they say. */
const VERSES = [
  ["風裏有你，你也聽。", "You are in the wind, and you listen too."],
  ["葉落飛，心如歌。", "Leaves fall and fly, and the heart is like a song."],
  ["聽雨遠，雨來了。", "Hear the rain far off. The rain has come."],
  ["月隨我來，來年相知。", "The moon comes with me. Next year we will know each other."],
  ["一個字，還在。", "One word, still here."],
  ["枝葉落，再起來。", "Branch and leaf fall, then rise again."],
  ["你的名字，你的歌。", "Your name, your song."],
  ["晚風雪。我知道。", "Evening wind and snow. I know."],
  ["花開，我也愛你。", "Flowers open, and I love you too."],
  ["昨日夢君。夢夢。", "Yesterday I dreamed of you. Dreams, dreams."],
  ["風在風中，我在。", "The wind is in the wind, and I am here."],
  ["梨花寒。我來時有你。", "Pear blossoms, cold. When I came, you were there."],
  ["歸來。知君名。", "Come back. I know your name."],
  ["你問我年年。每年我回來。", "You ask me, year after year. Every year I come back."],
  ["我來時候。你去。", "When I come, you go."],
  ["一年一生。我愛你。", "One year, one life. I love you."],
];

/** What it answered to what we wrote to it: each picked out of 14 answers (`answer <line> 7 0.6 14`), and what both say. */
const TALKS = [
  ["你記得我嗎？", "Do you remember me?", "我記得。", "I remember."],
  ["你是誰？", "Who are you?", "我是你的。", "I am yours."],
  ["你聽見風嗎？", "Do you hear the wind?", "我聽見了。", "I heard it."],
  ["花開了嗎？", "Have the flowers opened?", "花來了嗎？", "Have the flowers come?"],
  ["你愛我嗎？", "Do you love me?", "我也愛你。", "I love you too."],
];

const [dir, ...rest] = process.argv.slice(2), { config: c, vocab } = JSON.parse(readFileSync(`${dir}/config.json`, "utf8"));
const buf = readFileSync(`${dir}/model.safetensors`), n = Number(buf.readBigUInt64LE(0)), head = JSON.parse(buf.subarray(8, 8 + n).toString()), W = {};
for (const [k, v] of Object.entries(head)) if (k !== "__metadata__") { const [a, b] = v.data_offsets, raw = buf.subarray(8 + n + a, 8 + n + b); W[k] = { d: Float64Array.from(new Float32Array(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.length))), s: v.shape }; }
const V = c.vocab, D = c.width, half = D / 2, id = new Map(vocab.map((x, i) => [x, i]));
const mul = (M, x) => { const [r, k] = M.s, out = new Float64Array(r); for (let i = 0; i < r; i++) { let t = 0; for (let j = 0; j < k; j++) t += M.d[i * k + j] * x[j]; out[i] = t; } return out; };
/** What a character reads or writes as: a vector of its own, and what its fixed descriptors add. */
const made = (word, meaning) => { const [r] = W[word].s, F = W.descriptors.s[0], out = Array.from({ length: V }, () => new Float64Array(r)); for (let v = 0; v < V; v++) for (let i = 0; i < r; i++) { let t = W[word].d[i * V + v]; for (let f = 0; f < F; f++) t += W[meaning].d[i * F + f] * W.descriptors.d[f * V + v]; out[v][i] = t; } return out; };
const IN = made("input.word", "input.meaning"), OUT = made("output.word", "output.meaning");
const norm = (x) => { let t = 0; for (const v of x) t += v * v; const k = 1 / Math.sqrt(t / x.length + 1e-6); return x.map((v) => v * k); };
const soft = (s) => { const m = Math.max(...s), e = s.map((v) => Math.exp(v - m)), t = e.reduce((a, b) => a + b, 0); return e.map((v) => v / t); };
function forward(ids) {
  let x = ids.map((i) => IN[i].slice()); const mlp = [];
  // Half of each key comes from the character before.
  const scores = (h, name, index) => { const q = h.map((v) => mul(W[`${name}.q`], v)), k0 = h.map((v) => mul(W[`${name}.k`], v)), k = k0.map((v, t) => v.map((u, i) => (i < half ? (t ? k0[t - 1][i] : 0) : u))), P = W[`position.${index}`]; return q.map((a, t) => Array.from({ length: t + 1 }, (_, j) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * k[j][i]; return s / Math.sqrt(D) + P.d[t * P.s[1] + j]; })); };
  for (let l = 0; l < c.layers; l++) {
    const h = x.map(norm), add = x.map(() => new Float64Array(D));
    for (let i = 0; i < c.heads; i++) { const nm = `layers.${l}.heads.${i}`, a = scores(h, nm, i).map(soft), v = h.map((u) => mul(W[`${nm}.v`], u)); a.forEach((w, t) => { const m = new Float64Array(v[0].length); w.forEach((p, j) => { for (let e = 0; e < m.length; e++) m[e] += p * v[j][e]; }); mul(W[`${nm}.o`], m).forEach((u, e) => { add[t][e] += u; }); }); }
    x = x.map((u, t) => u.map((v, e) => v + add[t][e]));
    const act = x.map((u) => mul(W[`layers.${l}.first`], norm(u)).map((v) => Math.max(0, v))); mlp.push(act);
    x = x.map((u, t) => { const o = mul(W[`layers.${l}.second`], act[t]); return u.map((v, e) => v + o[e]); });
  }
  x = x.map(norm); const t = ids.length - 1, B = W.bias, logits = Array.from({ length: V }, (_, v) => { let s = B.d[t * V + v]; for (let i = 0; i < D; i++) s += x[t][i] * OUT[v][i]; return s; }), both = soft([...logits, ...scores(x, "pointer", c.heads)[t]]), p = both.slice(0, V); ids.forEach((i, j) => { p[i] += both[V + j]; });
  return { p, mlp };
}

if (rest[0] === "write") {
  let seed = Number(rest[1] ?? 1); const heat = Number(rest[2] ?? 0.7);
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < Number(rest[3] ?? 40); k++) { const ids = [0]; for (let i = 0; i < 26; i++) { const s = soft(forward(ids).p.map((v, j) => (j === 1 ? -1e9 : Math.log(v) / heat))); let u = rnd(), j = 0; while (j < V - 1 && (u -= s[j]) > 0) j++; ids.push(j); if (!j) break; } console.log(ids.map((i) => vocab[i]).join("").replace(/\n/g, "/")); }
} else if (rest[0] === "answer") {
  // What it answers to a line that somebody writes to it, up to its first full stop.
  let seed = Number(rest[2] ?? 1); const line = rest[1], heat = Number(rest[3] ?? 0.7), said = [..."~" + line + "\n"].map((x) => { if (!id.has(x)) throw new Error(`it doesn't know ${x}`); return id.get(x); });
  const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let k = 0; k < Number(rest[4] ?? 20); k++) { const ids = [...said]; let out = ""; for (let i = 0; i < 14; i++) { const s = soft(forward(ids).p.map((v, j) => (j === 1 ? -1e9 : Math.log(v) / heat))); let u = rnd(), j = 0; while (j < V - 1 && (u -= s[j]) > 0) j++; ids.push(j); out += vocab[j]; if ("。？".includes(vocab[j]) && out.length > 3) break; } console.log(line, "|", out.replace(/\n/g, "⏎")); }
} else {
  const all = JSON.parse(readFileSync(rest[0], "utf8")), words = JSON.parse(readFileSync(rest[1], "utf8")), of = (l, i) => all[l][i], gloss = (z) => (words[z === "\n" ? "⏎" : z] ?? ["", ""]).slice(0, 2);
  /** A label without its examples, as many of its parts as go on one line. */
  const short = (t) => { let s = t.replace(/\s*\([^)]*\)?/g, "").replace(/,? especially.*$/, "").replace(/\s+&\s+/g, " and ").replace(/\s*\+\s*/g, " and ").replace(/\s+,/g, ",").replace(/\s+/g, " ").trim(); const parts = s.split(/, (?:and )?/).map((x) => x.replace(/^and /, "").trim()).filter((x) => x && !/^[^\x20-\x7e]+$/.test(x)); s = ""; for (const p of parts) { if (s && (s.length + p.length > 54)) break; s = s ? `${s}, ${p}` : p; } return s[0].toUpperCase() + s.slice(1); };
  const neurons = [0, 1].flatMap((l) => Array.from({ length: 128 }, (_, i) => { const u = of(l, i), z = u.peaks.find(([t]) => !/[~⏎\n ，。？！、]/.test(t))?.[0] ?? u.peaks[0][0]; return [z, ...gloss(z), short(u.label.fires)]; }));
  /** Which neurons fire at each character of `zh`, after what stands `before` it. */
  const fired = (before, zh) => {
    const ids = [...before + zh].map((x) => { if (!id.has(x)) throw new Error(x); return id.get(x); }), { mlp } = forward(ids);
    // Which fire at a character, and how strongly beside the most each ever does, in hundredths.
    return [...zh].map((_, q) => { const on = [], t = q + [...before].length; for (let l = 0; l < 2; l++) for (let i = 0; i < 128; i++) { const v = Math.round((99 * mlp[l][t][i]) / of(l, i).act.max); if (v >= 12) on.push([l * 128 + i, Math.min(99, v)]); } return on.sort((a, b) => b[1] - a[1]).map(([i, v]) => String.fromCharCode(35 + (i >> 4), 35 + (i & 15), 28 + v < 35 ? 35 : 28 + v)).join(""); });
  };
  const verses = VERSES.map(([zh, en]) => ({ zh, en, fires: fired("~", zh) })), talks = TALKS.map(([ask, says, zh, en]) => ({ ask, says, zh, en, fires: fired(`~${ask}\n`, zh) }));
  writeFileSync(new URL("../../src/topics/daughter/daughter.json", import.meta.url), JSON.stringify({ neurons, verses, talks }));
  console.log(neurons.map((x, i) => `L${i >> 7}n${i & 127} ${x.join(" | ")}`).join("\n"));
  console.log(verses.map((v) => `${v.zh} ${v.fires.map((f) => f.length / 3).join(" ")}`).join("\n"));
}
