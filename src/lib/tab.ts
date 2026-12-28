// The icon in the browser's tab says which page it is (scripts/site/icons.mjs draws them), and is light or dark with the page.
// Every built page already names its own, one that goes with the browser's theme: that one stays until the page or the theme
// changes here.

const put = (rel: string, type: string, href: string) => {
  const link = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]${type}`);
  if (link && link.getAttribute("href") !== href) link.setAttribute("href", href);
};
let first = true;
/** `file`: the page's name in public/icons. */
export function tab(file: string, mode: "light" | "dark") {
  const same = first && mode === (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  first = false;
  put("icon", '[type="image/svg+xml"]', `/icons/${file}${same ? "" : `-${mode}`}.svg`);
  put("icon", '[type="image/png"]', `/icons/${file}.png`);
  put("apple-touch-icon", "", `/icons/${file}-touch.png`);
}
