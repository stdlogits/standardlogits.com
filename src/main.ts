import { hydrate, mount } from "svelte";
import "@stdlogits/logprob/logprob.css";
import "./site.css";
import App from "./App.svelte";
import { firing } from "./engine/stage.svelte";
import { pageAt } from "./lib/router.svelte";
import { have } from "./pages";
import { texts } from "./topics";

// The build prerenders every page into its own file (scripts/site/prerender.mjs), so the browser hydrates it; the dev
// server serves the empty shell, so there it mounts. 404.html marks #app data-missing.
void firing();
const target = document.getElementById("app")!, own = document.getElementById("texts");
if (own) Object.assign(texts, JSON.parse(own.textContent!));
const props = { path: location.pathname, missing: target.hasAttribute("data-missing") };
if (!props.missing) await have(pageAt(props.path).kind);
if (target.firstElementChild) hydrate(App, { target, props });
else mount(App, { target, props });

// A ring shows where the keyboard is. Chrome also draws one when an arrow key follows a click. Here only Tab brings it (site.css).
const root = document.documentElement;
addEventListener("pointerdown", () => root.toggleAttribute("data-hand", true), true);
addEventListener("keydown", (e) => { if (e.key === "Tab") root.removeAttribute("data-hand"); }, true);
