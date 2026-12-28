<script lang="ts">
  import { onMount, tick, untrack } from "svelte";
  import { fade } from "svelte/transition";
  import { Icon } from "@stdlogits/logprob";
  import Controls from "../ui/Controls.svelte";
  import More from "../ui/More.svelte";
  import { after, before, topic } from "../topics";
  import { router } from "../lib/router.svelte";
  import { lines } from "../lib/topic";
  import { nameWidth, tied } from "../lib/widths";
  import type { Control } from "../engine/play";
  import { measure } from "../engine/measure";
  import { OPENS, stage, ui } from "../engine/stage.svelte";
  import { settle } from "../lib/flight";
  import { arrive, entering, lift as takes } from "../lib/melt";
  import { LOST, view } from "../lib/view.svelte";

  // A topic's page: its name, one line that goes along with the picture's steps, the picture, and the way on.
  let { slug }: { slug: string } = $props();
  const t = $derived(topic(slug)!), text = $derived(lines(t));
  const next = $derived(after(slug)), last = $derived(before(slug));

  let step = $state(untrack(() => router.step)), room = $state<HTMLElement>(), title = $state<HTMLElement>(), side = $state<HTMLElement>(), foot = $state<HTMLElement>(), under = $state<HTMLElement>(), controls = $state<Control[]>([]), drag = false;
  const fit = $derived(nameWidth(t.title));
  const steps = $derived(text.length), end = $derived(step >= steps - 1);
  /** Where the last step leads: the next topic, and from the very last one to what is still missing. On a phone its name takes the dots' room, as much of it as there is. */
  let row = $state(0), narrow = $state(false), type = $state(17), go = $state<HTMLElement>();
  const goal = $derived(next ? { name: next.title, short: next.short, href: `/${next.slug}` } : { name: "Contribute", short: undefined, href: "/contribute" });
  const free = $derived(row - 48 - 12 - 67), wide = (s: string) => { void view.faces; return measure(s, type, 600); };
  const says = $derived.by(() => { const room = free; return low && tight && goal.short ? goal.short : !narrow || !row || wide(goal.name) <= room ? goal.name : goal.short && wide(goal.short) <= room ? goal.short : "Next topic"; });
  const full = $derived(end && narrow && wide(says) > free - steps * 18 - 16);
  /** On a phone on its side two things to set take the dots' room too. */
  let low = $state(false), least = $state(false);
  const sort = () => { const upright = matchMedia("(max-aspect-ratio: 1/1), (max-width: 480px)").matches; narrow = innerWidth <= 720 && upright; low = innerWidth < 1000 && !upright; least = low && innerWidth < 620; };
  const tight = $derived(low && controls.filter((c) => step >= (c.from ?? 0) && step <= (c.until ?? 99)).length > (least ? 0 : 1));
  const label = $derived(row ? Math.ceil(wide(end ? says : "Next")) + 1 : undefined);

  /** The bar at the foot is one sheet. It reaches as far as what is on it at this step: to the left where the window is wide, upward on a phone. What stands on it keeps its place meanwhile, the button that leads on above all. */
  let dock = $state<HTMLElement>(), across = $state(0), reach = $state<{ w: number; up: number }>(), tall = 0;
  $effect(() => {
    void [step, label, controls, row, across, tight, view.faces];
    if (!dock || !line || !go) return;
    const on = [...dock.querySelectorAll<HTMLElement>(".controls:not(.ghost) .control:not(.off)")], pad = parseFloat(getComputedStyle(dock).paddingRight), all = dock.querySelector<HTMLElement>(".controls:not(.ghost)"), swap = go.firstElementChild as HTMLElement;
    reach = { w: 2 * pad + (label ?? swap.offsetWidth) + go.offsetWidth - swap.offsetWidth + 8 + (tight ? 0 : steps * 18 + 16) + (step ? go.offsetHeight + 4 : on.length ? 0 : 10) + on.reduce((a, e, i) => a + e.offsetWidth + (i ? parseFloat(getComputedStyle(all!).columnGap) : 12), 0), up: all && !on.length ? all.offsetHeight + parseFloat(getComputedStyle(dock).rowGap) : 0 };
    // Another page's controls make the bar higher or lower at once. Its sheet starts from the height it had.
    const h = dock.offsetHeight, grew = h - tall;
    if (tall && Math.abs(grew) > 1 && !stage.still) dock.animate([{ top: `${parseFloat(getComputedStyle(dock, "::before").top) + grew}px` }, { top: `${reach.up}px` }], { pseudoElement: "::before", duration: 420, easing: "cubic-bezier(0.3, 0, 0.1, 1)" });
    tall = h;
  });
  /** Whether there is something to set the picture with at a step. */
  const sets = (n: number) => controls.some((c) => n >= (c.from ?? 0) && n <= (c.until ?? 99));
  /** The picture has the room of what it can be set to for as long as that is not there. */
  let gives = false, line = $state<HTMLElement>(), size = "";
  function space() {
    if (!room || !line) return;
    const r = room.getBoundingClientRect(), more = gives && !sets(step) ? Math.max(0, line.getBoundingClientRect().top - 8 - r.bottom - Math.min(28, innerHeight * 0.026)) : 0;
    return { x: r.left, y: r.top - up, w: r.width, h: r.height + more };
  }
  /** On a phone a part's card stands at the foot. The picture goes up as far as it takes to keep that part in sight. */
  let up = 0, covers = $state(false);
  $effect(() => {
    const card = ui.card, near = ui.near;
    untrack(() => {
      const p = near ? ui.part : null, base = room?.getBoundingClientRect().top ?? 0, most = base - Math.max(0, ...[title, side].map((e) => e?.getBoundingClientRect().bottom ?? 0)) - 6;
      const was = up; up = card && p ? Math.round(Math.max(0, Math.min(p.y + p.h / 2 + base - stage.box.y + 18 - card, most))) : 0;
      covers = up > 6; if (up !== was) place(true);
    });
  });
  const place = (soft = false) => { const box = space(); if (box) stage.place(box, soft); };
  /** The window has changed, or only what stands around the picture: then it goes over to its new room. */
  let shown = false;
  const again = () => { if (!shown) return; const now = `${innerWidth} ${innerHeight}`; sort(); if (go) type = parseFloat(getComputedStyle(go).fontSize); place(now === size); size = now; };
  onMount(() => { stage.turn = to; sort(); if (go) type = parseFloat(getComputedStyle(go).fontSize); if (entering()) arrive([side, foot], { delay: 150 }); const o = new ResizeObserver(again); o.observe(room!); addEventListener("resize", again); visualViewport?.addEventListener("resize", fingers); return () => { o.disconnect(); removeEventListener("resize", again); visualViewport?.removeEventListener("resize", fingers); document.body.style.touchAction = ""; stage.turn = () => {}; }; });

  /** The title is on its way from where it was pressed. The line under it waits until nothing passes over it any more. */
  let waits: Animation | undefined;
  const wait = (ms: number) => { waits?.cancel(); waits = stage.still ? undefined : under?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 280, delay: ms, fill: "backwards", easing: "ease" }); };
  let first = true, named = $state("");
  $effect.pre(() => { slug; untrack(() => {
    const set = dock?.querySelector<HTMLElement>(".controls:not(.ghost)"); if (set?.querySelector(".control:not(.off)") && !stage.still) leave(set);
    step = Math.min(router.step, text.length - 1);
    // A name of two lines moves what is around it: the lines that leave stay where they are, and the button goes over.
    if (stage.still || !title) return;
    const at = (e: Element) => e.getBoundingClientRect(), was = [title, under?.lastElementChild].filter((e) => e instanceof HTMLElement).map((e) => [e, at(e)] as const), more = side && at(side).top;
    void tick().then(() => {
      for (const [e, r] of was) Object.assign(e.style, { position: "absolute", width: `${r.width}px` });
      for (const [e, r] of was) { const now = at(e); e.style.translate = `${r.left - now.left}px ${r.top - now.top}px`; }
      const d = side ? more! - at(side).top : 0; if (Math.abs(d) > 0.5) side!.animate([{ translate: `0 ${d}px` }, { translate: "0 0" }], { duration: 360, easing: "cubic-bezier(.45,0,.2,1)" });
    });
  }); });
  // The name on the button stays what it was while it goes.
  $effect.pre(() => { if (end) named = says; });
  // A new topic: its picture comes up out of the last one's, and its title out of the words that were pressed.
  $effect(() => {
    const now = slug;
    untrack(() => {
      // The title of a page that was gone on to comes once the last one has left; one that was pressed flies up (below), and one that goes down into the picture lets it wait (flight.ts).
      if (!first && !view.pressed && !stage.still) title?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 110, fill: "backwards", easing: "ease" });
      first = false;
      stage.rise = 1; stage.lit = 0.13;
      const from = view.pressed; view.pressed = null; const card = takes(now);
      void topic(now)!.scene().then(async (m) => {
        if (now !== slug) { card?.gone(); return; }
        controls = m.default.controls ?? []; drag = !!m.default.drag; fingers();
        gives = lines(topic(now)!).some((_, i) => !sets(i));
        await tick();
        const grown = await stage.show(m.default, now, step, space(), card?.at);
        if (grown) card?.open(grown, OPENS * 1000); else card?.gone();
        shown = true;
        if (now === slug) settle(title, under);
      });
      void tick().then(() => {
        if (card || from) wait(card ? 470 : 480); // otherwise the two lines change over by themselves
        if (!from || !title || stage.still) return;
        const r = title.getBoundingClientRect(), size = parseFloat(getComputedStyle(title).fontSize), k = from.size ? from.size / size : Math.min(0.5, 17 / size);
        title.animate([{ transform: `translate(${from.x - (from.size ? 0 : (r.width * k) / 2) - r.left}px, ${from.y - (r.height * k) / 2 - r.top}px) scale(${k})`, opacity: from.size ? 1 : 0.2 }, { opacity: 1, offset: 0.25 }, { transform: "none", opacity: 1 }], { duration: card ? OPENS * 1000 : 760, easing: "cubic-bezier(.45,0,.2,1)" });
      });
      // What comes next is fetched ahead, so that it is there when it is wanted.
      const ahead = after(now); if (ahead) setTimeout(() => void ahead.scene().then((m) => m.default.load?.()), 1200);
    });
  });

  /** The controls of the page that is left fade where they stand, on the bar that closes over them. */
  function leave(set: HTMLElement) {
    const r = set.getBoundingClientRect(), d = dock!.getBoundingClientRect(), own = set.cloneNode(true) as HTMLElement, was = [...set.querySelectorAll("input")];
    own.querySelectorAll("input").forEach((e, i) => { e.value = was[i].value; }); own.querySelectorAll("[id]").forEach((e) => e.removeAttribute("id"));
    own.classList.add("ghost"); own.inert = true; own.setAttribute("aria-hidden", "true");
    Object.assign(own.style, { position: "absolute", right: `${d.right - r.right}px`, bottom: `${d.bottom - r.bottom}px`, width: `${r.width}px`, height: `${r.height}px`, pointerEvents: "none" });
    dock!.append(own); const a = own.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease", fill: "forwards" }); a.onfinish = a.oncancel = () => own.remove();
  }
  function to(n: number) {
    if (n < 0) { if (last) router.go(`/${last.slug}`, last.steps.length); return; }
    if (n >= steps) { router.go(goal.href); return; }
    step = n; up = 0; place(true); stage.step(n); router.keep({ step: n });
  }
  function key(e: KeyboardEvent) {
    if (e.metaKey || e.ctrlKey || e.altKey || view.search || (e.target as HTMLElement).closest?.("input, textarea, [role=dialog]")) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); to(step + 1); }
    else if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); to(step - 1); }
    else if (e.key === "Escape") stage.drop();
  }
  // A swipe over the picture is a step. Nothing on the page scrolls, so the browser leaves one finger to us, except where
  // the page has been made larger with two: there one finger moves about in it.
  const zoomed = () => (visualViewport?.scale ?? 1) > 1.05;
  function fingers() { document.body.style.touchAction = drag ? "none" : zoomed() ? "manipulation" : "pinch-zoom"; }
  let down: { x: number; y: number } | null = null;
  const press = (e: PointerEvent) => { down = e.pointerType === "mouse" || drag || !e.isPrimary || zoomed() || (e.target as HTMLElement).closest?.("input, .control, button:not(.pad), a:not(.pad), [data-card]") ? null : { x: e.clientX, y: e.clientY }; };
  const lift = (e: PointerEvent) => { if (!down) return; const dx = e.clientX - down.x, dy = e.clientY - down.y; down = null; if (Math.abs(dx) > 44 && Math.abs(dx) > Math.abs(dy) * 1.6) { stage.drop(); to(step + (dx < 0 ? 1 : -1)); } };
</script>

<svelte:window onkeydown={key} onpointerdown={press} onpointerup={lift} onpointercancel={() => (down = null)} />

<article class="plate">
  <header class="top plate-head plate-after">
    <div class="stack">{#key slug}<h1 class="plate-title" class:two={fit.two} style:--em={fit.em.toFixed(2)} style:--one={fit.one.toFixed(2)} bind:this={title} out:fade={{ duration: 110 }}>{t.title}</h1>{/key}</div>
    <div class="side plate-links" bind:this={side}>
      <span class="stack out">{#key t.explore?.[0]?.href}{#if t.explore?.length}<a class="link" href={t.explore[0].href} rel="external noreferrer" target="_blank" in:fade|global={{ duration: 240, delay: 110 }} out:fade|global={{ duration: 110 }}>{t.explore[0].label}<Icon name="external" size={14} /></a>{/if}{/key}</span>
      <More {t} {step} />
    </div>
    <div class="stack line" class:away={covers} bind:this={under}>{#key `${slug}${step}`}<p class="plate-says" style:--n={text[step]?.length} in:fade={{ duration: 260, delay: 120 }} out:fade={{ duration: 110 }}>{tied(text[step] ?? "")}</p>{/key}</div>
  </header>

  <div class="plate-room" bind:this={room}>{#if ui.lost}<p class="lost">{LOST}</p>{/if}</div>

  <footer class="plate-foot foot" bind:this={foot}>
    <div class="dock" bind:this={dock} bind:clientWidth={across} style:--w={reach && `${reach.w}px`} style:--up={reach && `${reach.up}px`}>
    {#if controls.length}<Controls {controls} {step} />{/if}
    <nav aria-label="Steps" class:last={full || tight} bind:clientWidth={row} bind:this={line}>
      <!-- On the first step there is none before it: the way back to where one came from is in the bar. -->
      <button type="button" class="btn round before" class:none={step === 0} inert={step === 0} aria-label="Previous step" data-tip="Previous step" onclick={() => to(step - 1)}><Icon name="left" size={20} /></button>
      <span class="dots" style:--n={steps}>{#each text as s, i (s)}<button type="button" class="dot" class:done={i < step} aria-label="Step {i + 1} of {steps}" aria-current={i === step ? "step" : undefined} onclick={() => to(i)}></button>{/each}</span>
      <button type="button" class="btn main tall plate-next" bind:this={go} onclick={() => to(step + 1)} aria-label={end ? goal.name : "Next"}><span class="swap" style:width={label ? `${label}px` : undefined}><span class:hid={end}>Next</span><span class:hid={!end}>{end ? says : named}</span></span><Icon name="right" /></button>
    </nav>
    </div>
  </footer>
  <p class="sr-only" aria-live="polite">{text[step]}</p>
</article>

<style>
  .top { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; gap: 6px var(--s6); }
  .stack { display: grid; min-width: 0; }
  .stack > * { grid-area: 1 / 1; }
  .out { justify-items: end; }
  .line { grid-column: 1 / -1; transition: opacity 240ms var(--ease); }
  .away { opacity: 0; }
  .side { display: flex; align-items: center; gap: var(--s5); white-space: nowrap; }
  .side .link { display: inline-flex; align-items: center; gap: 5px; }

  .foot { display: flex; justify-content: flex-end; }
  .dock { --tall: calc(var(--press) - 6px); --turn: 420ms cubic-bezier(0.3, 0, 0.1, 1); /* the sheet and all that stands on it go by this one, so that they stay together */ position: relative; isolation: isolate; display: flex; align-items: center; gap: 8px 12px; max-width: 100%; padding: 6px; }
  .dock::before { content: ""; position: absolute; z-index: -1; inset: 0 0 0 auto; width: min(var(--w, 100%), 100%); border-radius: calc(var(--tall) / 2 + 6px); background: var(--sheet); box-shadow: var(--rest-on); -webkit-backdrop-filter: blur(18px) saturate(1.5); backdrop-filter: blur(18px) saturate(1.5); transition: width var(--turn), top var(--turn); }
  nav { flex: none; display: flex; align-items: center; min-width: 0; }
  .dock .btn { height: var(--tall); border-radius: calc(var(--tall) / 2); }
  .dock .before { width: var(--tall); margin-right: 4px; transition: margin-right var(--turn), opacity 240ms var(--ease), scale var(--turn), background-color var(--fast) var(--ease); }
  .dock .none { margin-right: calc(-1 * var(--tall)); opacity: 0; scale: 0.8; }
  .dots { display: flex; align-items: center; width: calc(var(--n) * 18px + 16px); margin-right: 8px; transition: width var(--turn), opacity var(--in) var(--ease), visibility 0s, margin-left var(--turn); }
  .last .dots { width: 0; opacity: 0; visibility: hidden; transition-duration: 420ms, var(--out), 0s, 420ms; transition-delay: 0s, 0s, var(--out), 0s; }
  .dot { position: relative; display: grid; place-items: center; width: 18px; height: 40px; padding: 0; border: 0; background: transparent; cursor: pointer; transition: width var(--turn); }
  .dot::before { content: ""; width: 7px; height: 7px; border-radius: 4px; background: var(--ink3); opacity: 0.45; transition: width var(--turn), background-color var(--glide) var(--ease), opacity var(--glide) var(--ease); }
  .dot.done::before { opacity: 0.8; }
  .dot[aria-current] { width: 34px; }
  .dot[aria-current]::before { width: 24px; background: var(--night); opacity: 1; }
  .swap { display: grid; overflow: hidden; transition: width var(--turn); }
  .swap > span { grid-area: 1 / 1; justify-self: start; white-space: nowrap; transition: opacity var(--in) var(--ease) 80ms; }
  .swap > .hid { width: 0; opacity: 0; transition-duration: var(--out); transition-delay: 0ms; }

  @media (hover: hover) { .dot:hover::before { opacity: 1; } }
  @media (max-width: 860px) { .side .link { display: none; } }
  /* Where the window is upright, what the picture is set with stands over the way on. */
  @media (max-aspect-ratio: 1/1), (max-width: 480px) {
    .dock { flex: 0 1 620px; flex-direction: column; align-items: stretch; margin-inline: auto; }
    .dock::before { inset: var(--up, 0px) 0 0; width: auto; }
    .dock .none + .dots { margin-left: 10px; }
    .plate-next { margin-left: auto; }
  }
  @media (max-width: 720px) {
    .top { gap: 4px var(--s3); }
    /* The name alone gives its row its height, as on the home page. */
    .top > .stack:first-child { align-items: center; min-height: 38px; }
    .side { margin-block: -8px; }
    /* Two lines for every step, so that none of them moves the picture. */
    .line { min-height: calc(2 * 1.36 * var(--read)); align-content: start; }
  }
  @media (max-width: 340px) { .top > .stack:first-child { min-height: 33px; } .dots { width: calc(var(--n) * min(14px, 26px - var(--n) * 2px) + 16px); } .dot { width: min(14px, 26px - var(--n) * 2px); } .dot[aria-current] { width: 30px; } }
  /* On a phone the bar lies as near the edges as a part's card, which takes its place, and has the same corners. */
  @media (max-width: 720px) and (max-aspect-ratio: 1/1), (max-width: 480px) { .dock { --tall: 48px; flex: 1; max-width: none; padding: 8px; margin-inline: calc(8px - var(--gutter)); } .dock::before { border-radius: 32px; } }
  @media (max-width: 720px) and (max-height: 620px) { .dock { --tall: 44px; padding: 6px; gap: 6px; } .dock::before { border-radius: 28px; } }
  @media (max-height: 480px) and (min-width: 481px) { .side .link { display: none; } .top > .stack:first-child, .line { min-height: 0; } .dock { --tall: 40px; padding: 5px; } .dock::before { border-radius: 25px; } }
</style>
