<script lang="ts" module>
  // Opened from a press or a key: the field has to take the focus in the same moment, or a phone keeps its keyboard down
  // and the first letter is lost.
  let opened: ((from?: HTMLElement) => void) | null = null;
  export const openSearch = (from?: HTMLElement) => opened?.(from);
</script>

<script lang="ts">
  import { onMount, untrack } from "svelte";
  import { flip } from "svelte/animate";
  import { crossfade, fade } from "svelte/transition";
  import { Icon } from "@stdlogits/logprob";
  import { ease } from "../engine/maths";
  import { stage, ui } from "../engine/stage.svelte";
  import { GROUPS as ALL } from "../lib/topic";
  import { find, US } from "../lib/search";
  import { router } from "../lib/router.svelte";
  import { view } from "../lib/view.svelte";
  import end from "../pages/end";
  import { topic, topics } from "../topics";

  // The search. With nothing typed it holds the five places to start from, and behind one press the map: every topic there
  // is, by group. A topic that is typed toward flies from its place to its place among the results, and back when the letters
  // go. Where there is room, the chosen one's picture stands beside them, on the same stage as every other; opening it, it
  // grows into the page.
  let box = $state<HTMLDialogElement>(), field = $state<HTMLElement>(), input = $state<HTMLInputElement>(), list = $state<HTMLElement>(), query = $state(""), at = $state(0), bar = $state({ y: 0, h: 0, on: false }), roomy = $state(false), slim = $state(false), look = $state<HTMLElement>(), below = $state<HTMLElement>(), sheet = $state<HTMLElement>(), asked = $state(""), flying = $state(false), up = $state(false), all = $state(false), tall = $state(0), origin: HTMLElement | null = null, leaving = false;
  const GROUPS = ALL.filter((g) => topic(g.hub));
  const hubs = GROUPS.map((g) => topic(g.hub)!), results = $derived(query.trim() ? find(query) : hubs), groups = GROUPS.map((g) => { const own = topic(g.hub)!, named = g.id !== "model"; return { ...g, own, named, topics: [...topics.filter((t) => t.group === g.id && !(named && t === own)), ...(g.id === "tools" ? [US] : [])] }; });
  const here = $derived(router.page.kind === "topic" ? router.page.slug : router.page.kind === "contribute" ? US.slug : ""), calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const [send, receive] = crossfade({ duration: () => (calm() ? 0 : 460), easing: ease, fallback: (node) => { const o = +getComputedStyle(node).opacity; return { duration: calm() ? 0 : 240, easing: ease, css: (t) => `opacity: ${t * o}; translate: 0 ${(1 - t) * 8}px` }; } });
  $effect(() => { void query; at = 0; });
  $effect(() => { const root = document.documentElement; if (up) root.dataset.search = ui.peek ? "found" : ""; });
  // The light behind the chosen result glides to it.
  /** The line of the result that is meant; the list also holds those that are on their way out. */
  const row = () => list?.querySelector<HTMLElement>(`#found-${results[at]?.slug}`) ?? undefined;
  $effect(() => { void up; const li = results.length && (roomy || query.trim()) ? row() : undefined; untrack(() => { bar = li ? { y: li.offsetTop, h: li.offsetHeight, on: true } : { ...bar, on: false }; }); });

  /** The search is as high as what the keyboard leaves of the window, so that all it finds can be reached. */
  const size = () => { const v = visualViewport; slim = innerWidth <= 720; roomy = innerWidth >= 1000 && innerHeight >= 560; tall = Math.round(v ? v.height * v.scale : innerHeight); };
  const low = $derived(tall > 0 && tall < 480);
  // The picture of the chosen one, once the typing rests for a moment.
  let wait: ReturnType<typeof setTimeout> | undefined, seen = "";
  $effect(() => {
    const slug = up && roomy && !(all && !query.trim()) ? (results[at]?.slug ?? "") : "", el = look;
    clearTimeout(wait);
    if (slug === seen) return;
    if (!slug || !el) { seen = ""; if (up) stage.hide(); return; }
    wait = setTimeout(() => {
      seen = slug;
      void (slug === US.slug ? Promise.resolve({ default: end }) : topic(slug)!.scene()).then((m) => { const r = el.getBoundingClientRect(); if (seen === slug && r.width) void stage.peek(m.default, slug, { x: r.left, y: r.top, w: r.width, h: r.height }); });
    }, seen ? 90 : 160);
  });
  /** The way between the field's own place and the one it came out of. */
  function glide(from: HTMLElement | null, back = false) {
    const a = from?.getBoundingClientRect(), b = field?.getBoundingClientRect();
    if (!a || !b || !a.width || a.bottom < 0 || a.top > innerHeight || calm()) return null;
    const there = { transform: `translate(${a.left - b.left}px, ${a.top - b.top}px)`, width: `${a.width}px`, height: `${a.height}px` }, own = { transform: "none", width: `${b.width}px`, height: `${b.height}px` };
    const way = sheet!.animate(back ? [own, there] : [there, own], { duration: back ? 340 : 620, delay: back ? 80 : 0, fill: back ? "both" : "none", easing: "cubic-bezier(.2,0,0,1)" });
    stage.drive(way);
    flying = true; way.addEventListener("finish", () => { flying = back; });
    return way;
  }
  /** The map comes up behind the field: every name once the field has gone by it. */
  function unroll(from: HTMLElement | null) {
    const a = from?.getBoundingClientRect(), b = field?.getBoundingClientRect();
    if (!b || !below || calm()) return;
    const way = a && a.width ? a.bottom - b.bottom : 0, when = (p: number) => { let t = 0; while (t < 1 && ease(t) < p) t += 0.02; return t * 620; };
    for (const el of below.querySelectorAll<HTMLElement>(".found li, .whole, .bar")) {
      const y = el.getBoundingClientRect().top; if (y > innerHeight) continue;
      const delay = way > 40 && y < a!.bottom ? 30 + when((a!.bottom - y) / way) : 150 + (y / innerHeight) * 170;
      el.animate([{ opacity: 0, translate: "0 12px" }, { opacity: 1, translate: "0 0" }], { duration: 380, delay, fill: "backwards", easing: "cubic-bezier(.2,0,0,1)" });
    }
  }
  function open(from?: HTMLElement) {
    if (!box || box.open) return;
    router.stood = scrollY; size(); query = ""; all = false; leaving = false; seen = ""; up = true; origin = from ?? null; asked = calm() ? "" : (from?.querySelector(".asks .on")?.textContent ?? ""); bar.on = false; box.showModal(); input?.focus(); view.search = true;
    document.documentElement.dataset.search = ""; stage.veiled = true; stage.ripple();
    unroll(origin); glide(origin);
    if (origin) origin.style.visibility = "hidden"; // there is only one field: this is it
  }
  const done = () => { if (router.stood !== null && Math.abs(scrollY - router.stood) > 1) scrollTo(0, router.stood); router.stood = null; flying = false; if (origin) origin.style.visibility = ""; view.search = false; leaving = false; delete document.documentElement.dataset.search; stage.veiled = false; stage.wake(); };
  function close(at_once = false) {
    if (!box?.open || leaving) return;
    leaving = true; up = false; clearTimeout(wait); if (!at_once) stage.unpeek(); delete document.documentElement.dataset.search;
    if (at_once || calm()) { box.close(); return; }
    setTimeout(() => { stage.veiled = view.search && !leaving; stage.wake(); }, 90);
    // First the names go, then the field goes back over where they were, and last it gives way to the one it came out of.
    const all: Animation[] = [], out = (el: Element | null | undefined, ms: number) => { const x = el?.animate([{ opacity: 1 }, { opacity: 0 }], { duration: ms, fill: "forwards", easing: "ease" }); if (x) all.push(x); return x; };
    out(below, 130); out(box.querySelector(".close"), 130); out(input, 130); out(box.querySelector(".orb"), 130); asked = "";
    const way = glide(origin, true), last = () => { if (origin) origin.style.visibility = ""; out(box, 150)!.onfinish = () => { box?.close(); for (const x of all) x.cancel(); }; };
    if (way) { all.push(way); way.onfinish = last; } else last();
  }
  onMount(() => { size(); opened = open; addEventListener("resize", size); visualViewport?.addEventListener("resize", size); return () => { opened = null; removeEventListener("resize", size); visualViewport?.removeEventListener("resize", size); clearTimeout(wait); }; });

  function go(slug: string, from?: Element | null) {
    if (slug === here) return close(); // it is the page underneath
    const r = from?.getBoundingClientRect();
    // The name that was picked flies on as the page's title, and the rest of the page comes up around it.
    view.pressed = r && from ? { x: r.left, y: r.top + r.height / 2, size: parseFloat(getComputedStyle(from).fontSize) } : null;
    document.documentElement.dataset.from = "search"; setTimeout(() => delete document.documentElement.dataset.from, 700);
    close(true); router.go(`/${slug}`); document.getElementById("main")?.focus({ preventScroll: true });
  }
  /** Letters typed anywhere in the search go into its field. */
  function type(e: KeyboardEvent) { if (e.key.length === 1 && e.key !== " " && !e.metaKey && !e.ctrlKey && !e.altKey && e.target !== input) input?.focus(); }
  function key(e: KeyboardEvent) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { if (!results.length) return; e.preventDefault(); at = (at + (e.key === "ArrowDown" ? 1 : -1) + results.length) % results.length; }
    else if (e.key === "Enter" && results[at]) { e.preventDefault(); go(results[at].slug, row()?.querySelector(".t")); }
  }
  const press = (slug: string) => (e: MouseEvent) => { if (e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(slug, (e.currentTarget as HTMLElement).querySelector(".t")); };
</script>

<dialog class="search" class:low style:height={tall ? `${tall}px` : undefined} bind:this={box} aria-label="Search topics" onclose={done} onkeydown={type} oncancel={(e) => { e.preventDefault(); close(); }} onpointerdown={(e) => { if (e.target === box) close(); }}>
  <div class="in">
    <div class="head">
    <div class="field" bind:this={field}>
      <!-- Only the glass flies. The input stands where the field will be: an iPhone moves the whole page to wherever an input is when it takes the focus. -->
      <span class="own glass" bind:this={sheet} aria-hidden="true" {@attach (el) => stage.field(el as HTMLElement)}><Icon name="search" size={24} /><span class="hints">{#if asked}<span class="asked">{asked}</span>{/if}<span class="hint" class:gone={!!query} class:after={!!asked}>{slim ? "Search or ask" : "Search a topic or ask a question"}</span></span></span>
      <input class:flying bind:this={input} bind:value={query} onkeydown={key} oninput={() => stage.ripple()} type="text" inputmode="search" enterkeyhint="go" aria-label="Search a topic or ask a question" role="combobox" aria-expanded={results.length > 0} aria-controls="found" aria-activedescendant={results[at] ? `found-${results[at].slug}` : undefined} autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" />
      <button type="button" class="btn main round orb" class:on={!!query.trim() && results.length > 0} onclick={() => (results[at] ? go(results[at].slug, row()?.querySelector(".t")) : input?.focus())} aria-label={results[at] ? `Open ${results[at].title}` : "Search"} tabindex="-1"><Icon name="right" size={24} /></button>
    </div>
    <button type="button" class="btn round close" aria-label="Close" onclick={() => close()}><Icon name="close" size={20} /></button>
    </div>
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions (Escape and the button close it too) -->
    <div class="below" bind:this={below} onclick={(e) => { if (e.target === below) close(); }}>
      {#if query.trim() || !all}
        <div class="results" class:roomy>
          <div class="list">
          <span class="bar" class:on={bar.on} style:transform="translateY({bar.y}px)" style:height="{bar.h}px" aria-hidden="true"></span>
          <ul class="found" id="found" role="listbox" aria-label="Topics" bind:this={list}>
            {#each results as t, i (t.slug)}
              <li id="found-{t.slug}" role="option" aria-selected={i === at} animate:flip={{ duration: 420, easing: ease }}><a href="/{t.slug}" tabindex="-1" onpointermove={() => (at = i)} onclick={press(t.slug)}><span class="t" in:receive={{ key: t.slug }} out:send={{ key: t.slug }}>{t.title}</span><span class="s" out:fade={{ duration: calm() ? 0 : 90 }}>{t.says}</span></a></li>
            {/each}
          </ul>
          {#if !query.trim()}<button type="button" class="btn whole" onclick={(e) => { all = true; if (e.detail === 0 || matchMedia("(hover: hover)").matches) input?.focus(); }}>All topics</button>{/if}
          </div>
          {#if roomy && results[at]}<a class="look" bind:this={look} href="/{results[at].slug}" tabindex="-1" aria-hidden="true" onclick={press(results[at].slug)}></a>{/if}
          {#if !results.length}<p class="none">Nothing on that yet. <a class="link" href="/contribute" onclick={(e) => { e.preventDefault(); view.wanted = query.trim(); close(true); router.go("/contribute"); }}>Suggest it</a></p>{/if}
        </div>
      {:else}
        <div class="map">
          {#each groups as g (g.id)}
            <section><h2>{#if g.named}<a href="/{g.hub}" class:here={g.hub === here} aria-current={g.hub === here ? "page" : undefined} onclick={press(g.hub)}><span class="t" in:receive={{ key: g.hub }} out:send={{ key: g.hub }}>{g.own.title}</span></a>{:else}<span class="plain">{g.title}</span>{/if}</h2><ul>{#each g.topics as t (t.slug)}<li><a href="/{t.slug}" class:here={t.slug === here} aria-current={t.slug === here ? "page" : undefined} onclick={press(t.slug)}><span class="t" in:receive={{ key: t.slug }} out:send={{ key: t.slug }}>{t.title}</span></a></li>{/each}</ul></section>
          {/each}
        </div>
      {/if}
    </div>
  </div>
</dialog>

<style>
  .search { width: 100vw; max-width: none; height: 100vh; height: 100dvh; max-height: none; margin: 0; padding: 0; border: 0; background: transparent; color: var(--ink); overflow: hidden; }
  .search::backdrop { background: transparent; }
  /* As under the bar (App.svelte): on an iPhone the aurora starts softly under the clock. */
  @supports (-webkit-touch-callout: none) {
    .search::before { content: ""; position: absolute; inset: 0 0 auto; height: 68px; z-index: -1; pointer-events: none; background: linear-gradient(var(--paper), color-mix(in srgb, var(--paper) 88%, transparent) 20%, color-mix(in srgb, var(--paper) 50%, transparent) 50%, color-mix(in srgb, var(--paper) 12%, transparent) 80%, transparent); animation: soft 400ms var(--ease) backwards; }
  }
  @keyframes soft { from { opacity: 0; } }
  .in { --apart: var(--s6); display: flex; flex-direction: column; width: 100%; max-width: calc(1160px + 2 * var(--gutter)); height: 100%; margin: 0 auto; padding: clamp(24px, 7vh, 72px) var(--gutter) 0; pointer-events: none; }
  .in > :global(*) { pointer-events: auto; }
  .head { flex: none; display: flex; align-items: center; gap: var(--s4); }
  .close { flex: none; }
  .field { --in: 30px; position: relative; display: flex; align-items: center; flex: 1; min-width: 0; height: 72px; padding: 0 10px 0 calc(var(--in) + 38px); border-radius: 36px; }
  .own { position: absolute; inset: 0 auto auto 0; display: flex; align-items: center; gap: 14px; width: 100%; height: 100%; padding: 0 var(--in); border-radius: inherit; color: var(--ink); overflow: hidden; }
  .own > :global(svg) { flex: none; }
  .hints { display: grid; min-width: 0; font: 500 var(--read)/1.4 var(--text); letter-spacing: -0.012em; white-space: nowrap; }
  .hints > span { grid-area: 1 / 1; }
  .hint { color: var(--ink2); }
  .hint.gone { visibility: hidden; }
  /* The question that stood in the field gives way to what the field is for. */
  .asked { opacity: 0; animation: go 260ms var(--ease); }
  .hint.after { animation: come 420ms var(--ease) 160ms backwards; }
  @keyframes go { from { opacity: 1; } }
  input { position: relative; flex: 1; min-width: 0; height: 100%; padding: 0; border: 0; background: transparent; color: var(--ink); font: 500 var(--read)/1.4 var(--text); letter-spacing: -0.012em; outline: none; caret-color: var(--night); mask-image: linear-gradient(90deg, #000 calc(100% - 28px), transparent); }
  input.flying { caret-color: transparent; }
  .orb { --key: 52px; opacity: 0; scale: 0.8; transition: scale var(--in) var(--ease), opacity var(--in) var(--ease), background-color var(--fast) var(--ease); }
  .orb.on { opacity: 1; scale: 1; }
  .orb.on:active { scale: 0.94; }

  /* What is found scrolls by itself under the field, and is gone before it gets there. */
  .below { flex: 1; min-height: 0; display: grid; align-content: start; margin-inline: -8px; padding: var(--apart) 8px var(--s7); overflow: hidden auto; overscroll-behavior: contain; scrollbar-width: none; mask-image: linear-gradient(transparent, #000 var(--apart)); }
  .below > * { grid-area: 1 / 1; }
  .results { min-width: 0; }
  .results.roomy { display: grid; grid-template-columns: minmax(0, 430px) minmax(0, 1fr); gap: var(--s6); }
  .list { position: relative; }
  .look { display: block; height: min(520px, 100vh - 280px); }
  .bar { position: absolute; left: 0; right: 0; top: 0; border-radius: 22px; background: var(--pane); opacity: 0; transition: transform 320ms var(--ease), height 320ms var(--ease), opacity 200ms var(--ease); }
  .bar.on { opacity: 1; }
  .found { position: relative; display: grid; align-content: start; }
  .found a { display: grid; gap: 2px; padding: 14px 24px 16px 32px; border-radius: 22px; animation: come 420ms var(--ease); }
  @keyframes come { from { opacity: 0; } }
  .t { justify-self: start; display: inline-block; transform-origin: 0 50%; }
  .found .t { font: 600 var(--read)/1.36 var(--text); letter-spacing: -0.012em; }
  .s { color: var(--ink2); font: var(--type-control); text-wrap: pretty; }
  .whole { justify-self: start; margin: var(--s3) 0 0 12px; }
  .none { padding: 14px 32px; color: var(--ink2); font: var(--type-control); animation: come 300ms var(--ease) 120ms backwards; }
  .map { display: grid; grid-template-columns: repeat(5, auto); justify-content: space-between; gap: var(--s6) var(--s5); }
  h2 { padding-bottom: var(--s1); font: var(--type-label); }
  .plain { display: block; padding: 5px 0; }
  .map a { display: block; width: fit-content; margin-left: -12px; padding: 5px 12px; border-radius: 12px; color: var(--ink2); font: var(--type-control); transition: background-color var(--fast) var(--ease), color var(--fast) var(--ease); }
  .map a.here { background: var(--pane-2); color: var(--ink); }
  .map h2 a { color: var(--ink); font: var(--type-label); }
  @media (hover: hover) { .map a:hover { background: var(--pane-2); color: var(--ink); } }
  @media (max-height: 820px) { .in { --apart: var(--s5); padding-top: 28px; } .map a, .plain { padding-block: 2px; } }
  @media (max-width: 1120px) { .map { grid-template-columns: repeat(3, auto); } }
  @media (max-width: 720px) {
    .in { --apart: var(--s5); padding-top: calc(12px + env(safe-area-inset-top, 0px)); }
    .head { gap: var(--s2); }
    .field { --in: 24px; height: 60px; padding-right: 7px; border-radius: 30px; }
    .orb { --key: 46px; }
    .found a, .none { padding: 12px 22px 14px; } .whole { margin-left: 2px; }
    .map { grid-template-columns: minmax(0, 1fr); gap: var(--s5); }
    .map ul { display: flex; flex-wrap: wrap; gap: var(--s2); }
    .map a { margin: 0; padding: 9px 16px; border-radius: 20px; background: var(--pane); color: var(--ink); }
    .map a.here { background: var(--night); color: var(--paper); }
  }
  /* A wide window without room for the picture: what a topic is stands beside its name. */
  @media (min-width: 721px) { .results:not(.roomy) .found a { grid-template-columns: auto minmax(0, 1fr); align-items: baseline; gap: var(--s4); padding-block: 11px 12px; } }
  /* The keyboard is out: every line counts. */
  .low .in { --apart: var(--s3); padding-top: 12px; }
  .low .field { --in: 22px; height: 56px; padding-right: 6px; border-radius: 28px; }
  .low .orb { --key: 44px; }
  .low .found a { padding-block: 8px 9px; }
</style>
