// A line of maths as a tree, from a small part of TeX: x_{i}, W^{T}, \frac{a}{b}, \sqrt{a}, \sum_{i}, \text{softmax},
// \hat{x}, Greek letters and a few signs. \part{gate}{g} ties a symbol to the part of the picture called "gate":
// pointing at one lights the other. \quad stands between two lines of maths.

export type Node =
  | { t: "sym"; s: string; kind: "var" | "num" | "op" | "word" | "open" | "close" | "comma" | "space" }
  | { t: "row"; c: Node[] }
  | { t: "script"; base: Node; sub?: Node; sup?: Node }
  | { t: "frac"; a: Node; b: Node }
  | { t: "root"; a: Node }
  | { t: "over"; a: Node; mark: string }
  | { t: "part"; id: string; a: Node };

const SIGNS: Record<string, string> = {
  cdot: "·", odot: "⊙", otimes: "⊗", times: "×", approx: "≈", in: "∈", sum: "∑", prod: "∏", to: "→", le: "≤", ge: "≥", neq: "≠", ldots: "…", cdots: "⋯", partial: "∂", infty: "∞", sim: "∼", pm: "±", mid: "|", nabla: "∇", R: "ℝ", ll: "≪", gg: "≫", top: "⊤", dag: "†",
};
const GREEK: Record<string, string> = { alpha: "α", beta: "β", gamma: "γ", delta: "δ", epsilon: "ε", theta: "θ", lambda: "λ", mu: "μ", sigma: "σ", tau: "τ", phi: "φ", eta: "η", rho: "ρ", pi: "π", Delta: "Δ", Sigma: "Σ" };

/** The lines of maths in it. They stand beside each other where there is room. */
export const lines = (tex: string) => tex.split("\\quad").map((q) => q.trim());
export function parse(tex: string): Node {
  let i = 0;
  const group = (): Node => { if (tex[i] !== "{") return atom() ?? { t: "row", c: [] }; i += 1; const r = row("}"); i += 1; return r; };
  const word = () => { i += 1; const from = i; while (i < tex.length && tex[i] !== "}") i += 1; const s = tex.slice(from, i); i += 1; return s; };
  function atom(): Node | null {
    while (tex[i] === " ") i += 1;
    const c = tex[i];
    if (c === undefined || c === "}") return null;
    if (c === "{") return group();
    if (c === "\\") {
      i += 1; const from = i;
      if (!/[a-zA-Z]/.test(tex[i])) { const s = tex[i]; i += 1; return s === "," || s === ";" ? { t: "sym", s: " ", kind: "space" } : { t: "sym", s: s === "|" ? "‖" : s, kind: "op" }; }
      while (/[a-zA-Z]/.test(tex[i] ?? "")) i += 1;
      const name = tex.slice(from, i);
      if (name === "text") return { t: "sym", s: word(), kind: "word" };
      if (name === "frac") { const a = group(), b = group(); return { t: "frac", a, b }; }
      if (name === "sqrt") return { t: "root", a: group() };
      if (name === "hat" || name === "bar" || name === "tilde") return { t: "over", a: group(), mark: name === "hat" ? "ˆ" : name === "bar" ? "¯" : "˜" };
      if (name === "part") { const id = word(); return { t: "part", id, a: group() }; }
      if (GREEK[name]) return { t: "sym", s: GREEK[name], kind: "var" };
      if (SIGNS[name]) return { t: "sym", s: SIGNS[name], kind: ["partial", "nabla", "R"].includes(name) ? "word" : "op" };
      throw new Error(`maths: \\${name}`);
    }
    i += 1;
    if (/[0-9.]/.test(c)) { let s = c; while (/[0-9.,]/.test(tex[i] ?? "") && /[0-9]/.test(tex[i + (tex[i] === "," ? 1 : 0)] ?? "")) { s += tex[i]; i += 1; } return { t: "sym", s, kind: "num" }; }
    if (/[a-zA-Z]/.test(c)) return { t: "sym", s: c, kind: "var" };
    if ("([".includes(c)) return { t: "sym", s: c, kind: "open" };
    if (")]".includes(c)) return { t: "sym", s: c, kind: "close" };
    if (c === ",") return { t: "sym", s: ",", kind: "comma" };
    return { t: "sym", s: c === "-" ? "−" : c === "*" ? "·" : c, kind: "op" };
  }
  function row(end?: string): Node {
    const c: Node[] = [];
    while (i < tex.length && tex[i] !== end) {
      if (tex[i] === " ") { i += 1; continue; }
      if (tex[i] === "_" || tex[i] === "^") {
        const base = c.pop() ?? { t: "row", c: [] }, s: Extract<Node, { t: "script" }> = base.t === "script" ? base : { t: "script", base };
        const which = tex[i]; i += 1;
        if (which === "_") s.sub = group(); else s.sup = group();
        c.push(s); continue;
      }
      const a = atom();
      if (!a) break;
      // A minus with nothing before it belongs to the number behind it.
      if (a.t === "sym" && a.s === "−") { const last = c.findLast((q) => !(q.t === "sym" && q.kind === "space")); if (!last || (last.t === "sym" && (last.kind === "op" || last.kind === "open"))) a.kind = "open"; }
      c.push(a);
    }
    return c.length === 1 ? c[0] : { t: "row", c };
  }
  return row();
}
/** The line as plain text, for a screen reader. */
export function spoken(n: Node): string {
  switch (n.t) {
    case "sym": return n.s === " " ? " " : n.kind === "comma" ? ", " : n.kind === "op" ? ` ${n.s} ` : n.s;
    case "row": return n.c.map(spoken).join("");
    case "script": return `${spoken(n.base)}${n.sub ? ` sub ${spoken(n.sub)}` : ""}${n.sup ? ` to the ${spoken(n.sup)}` : ""} `;
    case "frac": return `(${spoken(n.a)}) over (${spoken(n.b)})`;
    case "root": return `the root of ${spoken(n.a)}`;
    case "over": return `${spoken(n.a)} ${n.mark === "ˆ" ? "hat" : n.mark === "¯" ? "bar" : "tilde"}`;
    case "part": return spoken(n.a);
  }
}
