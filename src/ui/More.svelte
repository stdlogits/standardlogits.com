<script lang="ts">
  import { Icon } from "@stdlogits/logprob";
  import Maths from "./Maths.svelte";
  import type { Topic } from "../lib/topic";

  // Everything beside the picture is one press away: the step in symbols, where to look for oneself, and where the topic
  // comes from. It opens under its button, and on a phone at the lower edge.
  let { t, step }: { t: Topic; step: number } = $props();
  let box = $state<HTMLDialogElement>(), own = $state<HTMLElement>(), at = $state({ top: 0, right: 0 });
  /** The line of symbols that holds at the step: its own, or the last one before it. */
  const sign = $derived(t.symbols?.slice(0, step + 1).findLast((x) => x) ?? null);
  const links = $derived([...(t.explore ?? []).map((x) => ({ title: x.label, href: x.href, by: "" })), ...(t.sources ?? []).map((s) => ({ title: s.title, href: s.href, by: `${s.by}, ${s.year}` }))]);
  $effect(() => { void t; if (box?.open) box.close(); });
  const show = () => { const r = own!.getBoundingClientRect(); at = { top: r.bottom + 10, right: innerWidth - r.right }; box?.showModal(); };
</script>

<button type="button" class="btn" bind:this={own} onclick={show}>More</button>
<dialog bind:this={box} aria-label="More about {t.title}" style:--top="{at.top}px" style:--right="{at.right}px" onpointerdown={(e) => { if (e.target === box) box.close(); }}>
  <div class="in">
    <!-- svelte-ignore a11y_autofocus -->
    <div class="line"><h2 tabindex="-1" autofocus>{t.title}</h2><button type="button" class="btn round" aria-label="Close" onclick={() => box?.close()}><Icon name="close" size={20} /></button></div>
    {#if sign}<div class="sign"><Maths tex={sign.tex} /><p>{sign.says}</p></div>{/if}
    {#if links.length}<ul>{#each links as x (x.href + x.title)}<li><a href={x.href} rel="external noreferrer" target="_blank"><span class="t">{x.title.replace(/-(?=\d)/g, "-\u2060")}{#if x.by}<span class="by">{x.by}</span>{/if}</span><Icon name="external" size={14} /></a></li>{/each}</ul>{/if}
  </div>
</dialog>

<style>
  dialog { position: fixed; inset: var(--top) var(--right) auto auto; width: min(calc(var(--label) * 25), calc(100vw - 2 * var(--gutter))); max-height: calc(100dvh - var(--top) - 24px); margin: 0; padding: 0; border: 0; border-radius: 24px; background: var(--frost); -webkit-backdrop-filter: blur(20px) saturate(1.3); backdrop-filter: blur(20px) saturate(1.3); box-shadow: var(--lift); color: var(--ink); overflow: auto; overscroll-behavior: contain; pointer-events: auto; opacity: 0; transition: opacity 160ms var(--ease), translate 160ms var(--ease), display 160ms allow-discrete, overlay 160ms allow-discrete; }
  dialog::backdrop { background: transparent; }
  dialog[open] { opacity: 1; animation: come 200ms var(--ease); }
  @keyframes rise { from { opacity: 0; translate: 0 32px; } }
  @keyframes come { from { opacity: 0; } }
  .in { display: grid; gap: var(--s3); padding: var(--s3); }
  .line { display: none; }
  .sign { display: grid; gap: var(--s2); padding: var(--s4) var(--s4) var(--s3); overflow-x: auto; font-size: var(--read); }
  .sign p { color: var(--ink2); font: var(--type-control); text-wrap: pretty; }
  li a { display: flex; align-items: center; justify-content: space-between; gap: var(--s4); padding: 11px var(--s4); border-radius: 12px; transition: background-color var(--fast) var(--ease); }
  li :global(svg) { flex: none; color: var(--ink3); }
  .t { display: grid; font: var(--type-control); text-wrap: pretty; }
  .by { color: var(--ink2); }
  @media (hover: hover) { li a:hover { background: var(--pane); } }
  @media (max-width: 720px) {
    .btn.round { padding: 0; }
    dialog { inset: auto 8px calc(8px + env(safe-area-inset-bottom, 0px)); width: auto; max-width: 560px; max-height: 80dvh; margin-inline: auto; border-radius: 28px; background: var(--raised); -webkit-backdrop-filter: none; backdrop-filter: none; box-shadow: var(--lift-low); translate: 0 24px; }
    dialog::backdrop { background: color-mix(in srgb, var(--paper) 40%, transparent); }
    dialog[open] { translate: 0 0; animation: rise 420ms cubic-bezier(0.16, 1, 0.3, 1); }
    dialog[open]::backdrop { animation: come 240ms var(--ease); }
    .in { gap: var(--s2); padding: var(--s4); }
    .line { display: flex; align-items: center; justify-content: space-between; padding-left: 12px; }
    h2 { outline: none; font: 600 var(--read)/1.4 var(--text); }
    .sign { padding: var(--s2) 12px var(--s3); }
    li a { min-height: 48px; padding: 10px 12px; }
    li a:active { background: var(--pane); }
  }
  @media (prefers-reduced-motion: reduce) { dialog[open] { animation-name: come; } }
</style>
