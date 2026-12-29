import { defineConfig, type Plugin } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";

/** Logprob's pre-paint theme script, served from the site's own origin at /theme-preflight.js (the CSP
 * allows no inline script) and written into the build as it is. index.html names the theme's key. */
function themePreflight(): Plugin {
  const PATH = "theme-preflight.js";
  const source = () => readFileSync(createRequire(import.meta.url).resolve(`@stdlogits/logprob/${PATH}`));
  return {
    name: "theme-preflight",
    configureServer(server) {
      server.middlewares.use(`/${PATH}`, (_request, response) => {
        response.setHeader("Content-Type", "text/javascript");
        response.end(source());
      });
    },
    generateBundle() {
      if (!this.environment.config.build.ssr) this.emitFile({ type: "asset", fileName: PATH, source: source() });
    },
  };
}

/** A mark of what the cards' pictures hold. Browsers keep them for a year (public/_headers), so redrawn ones need a new address. */
const pictures = () => { const h = createHash("sha256"), at = new URL("public/pictures/", import.meta.url); for (const f of readdirSync(at).sort()) h.update(readFileSync(new URL(f, at))); return h.digest("hex").slice(0, 8); };

// `npm run build` builds the client into dist, builds src/server.ts for Node into .ssr, and
// scripts/site/prerender.mjs renders every page into a file of its own in dist, which main.ts hydrates.
export default defineConfig({
  plugins: [svelte(), themePreflight()],
  // Logprob ships .svelte.ts modules, which vite-plugin-svelte's dependency pre-bundling (7.0 to 7.3)
  // hands to Svelte with their types still in. The dev server serves it as source instead, and the
  // server build compiles it rather than leaving it to Node.
  optimizeDeps: { exclude: ["@stdlogits/logprob"] },
  ssr: { noExternal: ["@stdlogits/logprob"] },
  build: {
    target: "es2022", assetsInlineLimit: 0, manifest: true, cssCodeSplit: false, // a page is drawn from its HTML, before its own code is there: the styles come with it
    // What every page needs is one file, and not one for each piece that some page happens to share.
    rolldownOptions: { output: { codeSplitting: { groups: [{ name: "site", test: /src\/App\.svelte$/ }] } } },
  },
  define: { __PICTURES__: JSON.stringify(pictures()) },
  server: { port: 5190 },
  preview: { port: 5191 },
});
