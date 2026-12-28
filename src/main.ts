import { hydrate, mount } from "svelte";
import "@stdlogits/logprob/logprob.css";
import "./site.css";
import App from "./App.svelte";

// The build prerenders every page into its own file (scripts/site/prerender.mjs), so the browser hydrates it; the dev
// server serves the empty shell, so there it mounts. 404.html marks #app data-missing.
const target = document.getElementById("app")!;
const props = { path: location.pathname, missing: target.hasAttribute("data-missing") };
if (target.firstElementChild) hydrate(App, { target, props });
else mount(App, { target, props });
