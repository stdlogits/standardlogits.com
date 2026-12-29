#!/usr/bin/env node
// The last step of `npm run build`: every page is rendered once, with the server build of src/server.ts in .ssr, into a
// file of its own in dist, where main.ts hydrates it. Cloudflare Pages serves dist/mlp.html at /mlp, and dist/404.html,
// with a 404, for any path without a file. Crawlers, link previews and readers without script get each page as HTML.
// It also writes sitemap.xml and llms.txt, which list the same pages.

import { access, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = resolve(fileURLToPath(import.meta.url), "../../..");
const at = (path) => resolve(root, path);
const SITE = "https://standardlogits.com";

const { render, App, texts, topics, GROUPS } = await import(pathToFileURL(at(".ssr/server.js")).href);
const shell = await readFile(at("dist/index.html"), "utf8");
for (const mark of ["<!--ssr-head-->", "<!--ssr-body-->"]) if (!shell.includes(mark)) throw new Error(`dist/index.html lost its ${mark}`);
const manifest = JSON.parse(await readFile(at("dist/.vite/manifest.json"), "utf8")), assets = await readdir(at("dist/assets"));

const esc = (s) => s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const there = (path) => access(at(path)).then(() => true, () => false);

// ---------- what each page says about itself

const ABOUT = "A visual guide to interpretability and to the neurons inside language models.";
const ORGANIZATION = { "@type": "Organization", "@id": `${SITE}/#organization`, name: "Standard Logits", url: `${SITE}/` };
const PEOPLE = [
  { "@type": "Person", "@id": `${SITE}/#treetown`, name: "treetown", alternateName: "@treetowntree", url: "https://logits.ml", sameAs: ["https://x.com/treetowntree"], worksFor: { "@id": ORGANIZATION["@id"] } },
  { "@type": "Person", "@id": "https://a9l.im/#person", name: "a9lim", alternateName: "@_a9lim", url: "https://a9l.im/", sameAs: ["https://github.com/a9lim", "https://x.com/_a9lim"], worksFor: { "@id": ORGANIZATION["@id"] } },
  { "@type": "Person", "@id": `${SITE}/#lyra`, name: "lyra", alternateName: "@_lyraaaa_", url: "https://lyraaaa.dev/", sameAs: ["https://x.com/_lyraaaa_", "https://github.com/lyramakesmusic"], worksFor: { "@id": ORGANIZATION["@id"] } },
];
const WEBSITE = { "@type": "WebSite", "@id": `${SITE}/#website`, url: `${SITE}/`, name: "Standard Logits", inLanguage: "en", publisher: { "@id": ORGANIZATION["@id"] } };

const pages = [
  { path: "/", file: "index", view: "src/pages/Home.svelte", title: "Standard Logits does interpretability", says: ABOUT, alt: "“Standard Logits does interpretability” under an aurora made of a language model’s neurons.",
    graph: [{ ...ORGANIZATION, logo: `${SITE}/icon-512.png`, sameAs: ["https://github.com/stdlogits", "https://huggingface.co/stdlogits"], member: PEOPLE.map((p) => ({ "@id": p["@id"] })) }, ...PEOPLE, { ...WEBSITE, description: ABOUT }] },
  { path: "/topics", file: "topics", view: "src/pages/Topics.svelte", title: "Topics", says: "All topics by category.", graph: [ORGANIZATION, WEBSITE] },
  { path: "/contribute", file: "contribute", view: "src/pages/Contribute.svelte", title: "Contribute to Standard Logits", says: "Suggest a topic or contact us.", graph: [ORGANIZATION, WEBSITE] },
  ...topics.map((t) => {
    const way = []; for (let u = t; u; u = topics.find((x) => x.slug === u.up)) way.unshift(u);
    const url = `${SITE}/${t.slug}`;
    return {
      path: `/${t.slug}`, file: t.slug, title: t.title, says: t.says, view: "src/pages/Topic.svelte", scene: `src/topics/${t.slug}/scene.ts`, alt: `${t.title}: ${t.says}`,
      graph: [
        ORGANIZATION, WEBSITE,
        { "@type": "LearningResource", "@id": `${url}#topic`, url, name: t.title, description: t.says, image: `${SITE}/cards/${t.slug}.webp`, inLanguage: "en", learningResourceType: "Interactive explanation", isAccessibleForFree: true, isPartOf: { "@id": WEBSITE["@id"] }, publisher: { "@id": ORGANIZATION["@id"] },
          ...(t.sources?.length ? { citation: t.sources.map((s) => ({ "@type": "CreativeWork", name: s.title, url: s.href, author: s.by, datePublished: String(s.year) })) } : {}) },
        { "@type": "BreadcrumbList", itemListElement: [{ name: "Standard Logits", item: `${SITE}/` }, ...way.map((u) => ({ name: u.title, item: `${SITE}/${u.slug}` }))].map((x, i) => ({ "@type": "ListItem", position: i + 1, ...x })) },
      ],
    };
  }),
];

// ---------- what each page loads

const face = (name) => assets.find((f) => f.startsWith(`${name}-latin-`) && !f.startsWith(`${name}-latin-ext`));
const FACES = ["WixMadeforDisplay", "WixMadeforText-normal"].map(face);
if (FACES.some((f) => !f)) throw new Error("dist/assets has not the two faces the first paint needs");
/** The files of a page and its picture that the entry doesn't load by itself. */
function chunks(...ids) {
  const entry = new Set(), out = new Set();
  const walk = (key, into) => { const m = manifest[key]; if (!m || into.has(m.file) || entry.has(m.file)) return; into.add(m.file); for (const k of m.imports ?? []) walk(k, into); };
  walk("index.html", entry); for (const id of ids) if (id) { if (!manifest[id]) throw new Error(`the build has no ${id}`); walk(id, out); }
  return [...out];
}
const loads = (page) => [
  ...FACES.map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`),
  ...chunks(page.view, page.scene).map((f) => `<link rel="modulepreload" href="/${f}" />`),
];

async function head(page) {
  const url = SITE + page.path, own = `cards/${page.file}.webp`, card = `${SITE}/${(await there(`dist/${own}`)) ? own : "cards/index.webp"}`, alt = card.endsWith(own) && page.alt ? page.alt : pages[0].alt;
  return [
    `<meta name="description" content="${esc(page.says)}" />`,
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="${page.scene ? "article" : "website"}" />`,
    `<meta property="og:site_name" content="Standard Logits" />`,
    `<meta property="og:locale" content="en_US" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.says)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${card}" />`,
    `<meta property="og:image:type" content="image/webp" />`,
    `<meta property="og:image:width" content="1800" />`,
    `<meta property="og:image:height" content="945" />`,
    `<meta property="og:image:alt" content="${esc(alt)}" />`,
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:image:alt" content="${esc(alt)}" />`,
    ...loads(page),
    // The page's paragraphs, for the browser to go on from what it was sent.
    ...(texts[page.file] ? [`<script type="application/json" id="texts">${JSON.stringify({ [page.file]: texts[page.file] }).replace(/</g, "\\u003c")}</script>`] : []),
    `<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": page.graph }).replace(/</g, "\\u003c")}</script>`,
  ].join("\n    ");
}

// ---------- the pages

/** Every topic as a link: for readers without script, who can't open the search. They read a page's paragraphs one under the other. */
const INDEX = `<noscript><style>.told, .told .step, .told h2 { position: static !important; width: auto !important; height: auto !important; max-width: 40em; max-height: none !important; mask: none !important; clip: auto !important; clip-path: none !important; white-space: normal !important; opacity: 1 !important; visibility: visible !important; } .told h2 { margin: 1.4em 0 0.4em !important; } .plate { height: auto !important; min-height: 0 !important; overflow: visible !important; } .explain, .plate-foot { display: none !important; }</style><nav aria-label="All topics">${GROUPS.map((g) => `<h2>${esc(g.title)}</h2><ul>${topics.filter((t) => t.group === g.id).map((t) => `<li><a href="/${t.slug}">${esc(t.title)}</a>: ${esc(t.says)}</li>`).join("")}</ul>`).join("")}</nav></noscript>`;

/** The page's own icon in place of the home page's (scripts/site/icons.mjs). */
async function marked(html, file) {
  if (!(await there(`dist/icons/${file}.svg`))) throw new Error(`no icon for ${file}: draw one in scripts/site/glyphs.mjs and run npm run icons`);
  return html.replaceAll("/icons/index", `/icons/${file}`);
}
function fill(html, props, more) {
  const { head, body } = render(App, { props });
  return html.replace("<!--ssr-head-->", () => `${head}\n    ${more}`).replace("<!--ssr-body-->", () => body).replace("<!--index-->", () => INDEX);
}
for (const page of pages) await writeFile(at(`dist/${page.file}.html`), fill(await marked(shell, page.file), { path: page.path, missing: false }, await head(page)));
// The missing page says nothing about the site beyond its name, and main.ts hydrates it as missing.
await writeFile(at("dist/404.html"), fill(shell.replace('<div id="app">', '<div id="app" data-missing>'), { path: "/404", missing: true }, ['<meta name="robots" content="noindex" />', ...loads({})].join("\n    ")));

// ---------- the lists of them

await writeFile(at("dist/sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join("\n")}\n</urlset>\n`);
const intro = await readFile(at("scripts/site/llms.md"), "utf8");
const list = GROUPS.map((g) => `### ${g.title}\n\n${topics.filter((t) => t.group === g.id).map((t) => `- [${t.title}](${SITE}/${t.slug}): ${t.says} ${t.steps.join(" ").replace(/\u00a0/g, " ").replace(/\u2060/g, "")}`).join("\n")}`).join("\n\n");
await writeFile(at("dist/llms.txt"), intro.replace("<!--topics-->", () => list));

await rm(at("dist/.vite"), { recursive: true, force: true });
await rm(at(".ssr"), { recursive: true, force: true });
console.log(`prerendered ${pages.length} pages, dist/404.html, sitemap.xml and llms.txt`);
