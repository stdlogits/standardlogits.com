// What the pages share that is not in the address: whether the search is open, where on the picture the last press was (the next page's title comes out of it), and what was searched for in
// vain (the contribute page starts with it). `faces` counts how often the page's own faces have come in: what was laid
// out by measured widths is laid out again then.
export const view = $state({ search: false, pressed: null as { x: number; y: number; size?: number } | null, wanted: "", faces: 0, /** The page of all topics: the category it shows, and how. */ sort: "all", /** The category on the home page's shelf. */ shelf: "start", shown: "cards" as "cards" | "list", /** The paragraph under a topic's line is open. It stays so from step to step and from page to page. */ told: false });
/** What stands in a picture's place where it can't be drawn. */
export const LOST = "This browser can’t draw the pictures. They need WebGL 2.";
