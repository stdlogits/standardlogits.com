// What Neuron Lens knows about a unit, from its public MCP server.
//   node tools/unit.mjs L18n5425 [model]        one unit (model: qwen3.5-2b unless said)
//   node tools/unit.mjs find "birds of prey" [model]
const [what, a, b] = process.argv.slice(2), find = what === "find", model = (find ? b : a) ?? "qwen3.5-2b";
const call = async (name, args) => {
  const r = await fetch("https://neuron-lens.com/mcp", { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name, arguments: args } }) });
  const d = await r.json();
  return d.result?.content?.map((c) => c.text).join("\n") ?? JSON.stringify(d.error);
};
const [, layer, kind, index] = /^L(\d+)(n|ov|qk|Q|V)(\d+)$/.exec(what ?? "") ?? [], KIND = { n: "mlp_neuron", ov: "ov_neuron", qk: "qk_neuron", Q: "head", V: "head" };
const text = await (find ? call("search_units", { query: a, model, limit: 20 }) : call("get_unit", { model, layer: Number(layer), kind: KIND[kind], index: Number(index) }));
try { console.log(JSON.stringify(JSON.parse(text), null, 1)); } catch { console.log(text); }
