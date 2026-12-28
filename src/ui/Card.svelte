<script lang="ts">
  import { fade } from "svelte/transition";
  import { Icon } from "@stdlogits/logprob";
  import { stage, ui } from "../engine/stage.svelte";
  import { topic } from "../topics";
  import { view } from "../lib/view.svelte";

  // What a part of the picture says about itself, on frosted glass beside it. On a phone it takes the place of the page's
  // foot, with a button of its own beside its name; with a mouse, pressing the part itself opens its page.
  let el = $state<HTMLElement>(), w = $state(0), h = $state(0), vw = $state(1000), vh = $state(800);
  const part = $derived(ui.part), slim = $derived(vw < 720);
  const to = $derived(part?.to ? topic(part.to) : undefined), goal = $derived(to && to.title !== part?.name && to.title.length + (part?.name.length ?? 0) < 30 ? to.title : "Open");
  // On a phone the foot of the page makes room for it.
  const low = $derived(slim && !!part?.note && !view.search);
  $effect(() => { document.documentElement.toggleAttribute("data-told", low); ui.card = low && h && el ? el.getBoundingClientRect().top : 0; });
  const WHERE: Record<string, string> = { "neuron-lens.com": "Neuron Lens", "drowse.ai": "Drowse", "www.neuronpedia.org": "Neuronpedia", "github.com": "GitHub", "huggingface.co": "Hugging Face" };
  const where = $derived(part?.href ? (WHERE[new URL(part.href).host] ?? "") : "");
  const at = $derived.by(() => {
    if (!part || slim) return { x: 0, y: 0 };
    // Never over the page's name and its links: above the picture nothing is covered.
    const roof = Math.max(76, stage.box.y - 6), gap = 12, x = Math.min(Math.max(part.x - w / 2, 12), vw - w - 12), over = part.y - part.h / 2 - gap - h, under = part.y + part.h / 2 + gap;
    if (part.h > vh * 0.3) { // a tall part: the card goes beside it
      const right = part.x + part.w / 2 + gap, left = part.x - part.w / 2 - gap - w;
      return { x: right + w < vw - 12 ? right : Math.max(12, left), y: Math.min(Math.max(part.y - h / 2, roof), vh - h - 12) };
    }
    return { x, y: over > roof ? over : Math.min(under, vh - h - 12) };
  });
</script>

<svelte:window bind:innerWidth={vw} bind:innerHeight={vh} />

{#if part && part.note && !view.search}
  <aside class="card" class:slim data-card bind:this={el} bind:offsetWidth={w} bind:offsetHeight={h} style:transform={slim ? undefined : `translate(${at.x}px, ${at.y}px)`} transition:fade={{ duration: 120 }}>
    <p class="name">{part.name}{#if (part.to || part.href) && !slim}<Icon name={part.to ? "right" : "external"} size={14} />{/if}</p>
    <p class="note">{part.note}</p>
    {#if slim && part.to && to}<a class="btn main open" href="/{part.to}" onclick={(e) => { e.preventDefault(); stage.open(part); }} aria-label="Open {to.title}">{goal}<Icon name="right" size={14} /></a>
    {:else if slim && part.href}<a class="btn main open" href={part.href} rel="external noreferrer" target="_blank" aria-label={where ? `Open on ${where}` : "Open"}>{where && part.name.length + where.length < vw / 14 ? where : "Open"}<Icon name="external" size={14} /></a>{/if}
  </aside>
{/if}

<style>
  .card { position: fixed; left: 0; top: 0; z-index: 6; display: grid; gap: var(--s1); max-width: calc(var(--label) * 20); padding: 14px 20px 16px; border-radius: 20px; background: var(--frost); box-shadow: var(--lift); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); pointer-events: none; transition: transform var(--glide) var(--ease); }
  .name { display: flex; align-items: center; gap: 6px; font: var(--type-label); }
  .name :global(svg) { color: var(--ink3); }
  .note { color: var(--ink2); font: 500 var(--label)/1.4 var(--text); text-wrap: pretty; }
  .slim { top: auto; right: var(--s2); left: var(--s2); bottom: calc(var(--s2) + env(safe-area-inset-bottom, 0px)); max-width: none; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: var(--s4); padding: 10px 10px 16px 20px; border-radius: 32px; box-shadow: var(--lift-low); pointer-events: auto; }
  .slim .name { min-height: 44px; }
  .slim .note { grid-column: 1 / -1; padding-right: 10px; }
  .open { grid-area: 1 / 2; }
</style>
