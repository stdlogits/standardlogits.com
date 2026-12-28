<script lang="ts">
  import { lines, parse, spoken, type Node } from "../lib/maths";
  import { ui, stage } from "../engine/stage.svelte";

  // One line of maths, set in the site's own face: letters italic, words and numbers upright, as Logprob has no second face.
  let { tex }: { tex: string } = $props();
  const trees = $derived(lines(tex).map(parse));
</script>

{#snippet draw(n: Node)}
  {#if n.t === "sym"}<span class={n.kind}>{n.s}</span>
  {:else if n.t === "row"}{#each n.c as c, i (i)}{@render draw(c)}{/each}
  {:else if n.t === "script"}<span class="script" class:big={n.base.t === "sym" && (n.base.s === "∑" || n.base.s === "∏")}>{@render draw(n.base)}<span class="scripts" class:both={n.sub && n.sup}>{#if n.sup}<span class="sup">{@render draw(n.sup)}</span>{/if}{#if n.sub}<span class="sub">{@render draw(n.sub)}</span>{/if}</span></span>
  {:else if n.t === "frac"}<span class="frac"><span>{@render draw(n.a)}</span><span class="bar"></span><span>{@render draw(n.b)}</span></span>
  {:else if n.t === "root"}<span class="root"><svg viewBox="0 0 10 20" preserveAspectRatio="none" aria-hidden="true"><path d="M0.5 12 2.6 10.6 5.4 18.6 9.6 0.9" fill="none" stroke="currentColor" stroke-width="1.5" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round" /></svg><span class="under">{@render draw(n.a)}</span></span>
  {:else if n.t === "over"}<span class="over" class:high={n.a.t === "sym" && /[A-Z]/.test(n.a.s)}><span class="mark">{n.mark}</span>{@render draw(n.a)}</span>
  {:else}<span class="part" role="presentation" class:on={ui.near === n.id} onpointerenter={() => { ui.near = n.id; stage.wake(); }} onpointerleave={() => { ui.near = ""; stage.wake(); }}>{@render draw(n.a)}</span>{/if}
{/snippet}

{#each trees as tree, i (i)}{#if i}{" "}{/if}<span class="maths" class:more={i < trees.length - 1} role="math" aria-label={spoken(tree)}><span aria-hidden="true">{@render draw(tree)}</span></span>{/each}

<style>
  .maths { display: inline-block; font: 500 1em/1.5 var(--text); font-variant-numeric: lining-nums; white-space: nowrap; }
  .more { margin-inline-end: 1.1em; }
  .var { font-style: italic; padding-inline: 0.02em; }
  .op { padding-inline: 0.24em; }
  .comma { padding-inline-end: 0.26em; }
  .big > .op { padding-inline: 0.18em 0; }
  .big:first-child > .op { padding-inline-start: 0; }
  .big > .scripts { margin-inline-end: 0.36em; }
  .word { padding-inline-end: 0.06em; }
  .close + .var, .close + .word { padding-inline-start: 0.08em; }
  .script { display: inline-flex; align-items: center; }
  .scripts { display: inline-flex; flex-direction: column; margin-inline-start: 0.04em; font-size: 0.68em; line-height: 1.15; }
  .scripts .op { padding-inline: 0.08em; }
  .scripts:not(.both) .sup { translate: 0 -0.62em; }
  .scripts:not(.both) .sub { translate: 0 0.5em; }
  .both { gap: 0.02em; }
  .frac { display: inline-flex; flex-direction: column; align-items: center; vertical-align: middle; margin-inline: 0.18em; font-size: 0.84em; line-height: 1.3; }
  .bar { align-self: stretch; height: 1.5px; margin-block: 0.08em; border-radius: 1px; background: currentColor; }
  .root { position: relative; display: inline-block; margin-inline-end: 0.12em; padding-inline-start: 0.62em; }
  .root svg { position: absolute; inset: 0 auto 0 0; width: 0.62em; height: 100%; overflow: visible; }
  .under { display: inline-block; padding: 0.06em 0.12em 0; box-shadow: inset 0 1.5px 0 currentColor; line-height: 1.3; }
  .over { position: relative; }
  .mark { position: absolute; left: 50%; top: -0.16em; translate: -42% 0; font-style: normal; }
  .high .mark { top: -0.4em; translate: -34% 0; }
  .part { margin-inline: 0.04em; padding: 0.02em 0.14em; border-radius: 0.24em; background: var(--pane); transition: background-color var(--fast) var(--ease); }
  .part.on { background: color-mix(in srgb, var(--air) 34%, transparent); }
</style>
