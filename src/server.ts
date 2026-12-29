// The server build's entry (`vite build --ssr`): scripts/site/prerender.mjs renders every page with it.
import { all } from "./pages";
import { texts } from "./topics";

await all();

for (const [file, text] of Object.entries(import.meta.glob<string[]>("./topics/*/tell.json", { eager: true, import: "default" }))) texts[file.split("/")[2]] = text;

export { render } from "svelte/server";
export { default as App } from "./App.svelte";
export { texts, topics } from "./topics";
export { GROUPS } from "./lib/topic";
