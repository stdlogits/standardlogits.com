<script lang="ts">
  import { Segmented } from "@stdlogits/logprob";
  import type { Control } from "../engine/play";
  import { onMount } from "svelte";
  import { stage } from "../engine/stage.svelte";

  // What a picture can be set to. A control that belongs to a later step keeps its room from the start, so nothing moves
  // when it comes; two that are never there together share one place.
  let { controls, step }: { controls: Control[]; step: number } = $props();
  let values = $state<Record<string, any>>({});
  $effect.pre(() => { values = Object.fromEntries(controls.map((c) => [c.id, c.kind === "button" ? 0 : c.value])); });
  const set = (id: string, v: unknown) => { values[id] = v; if (stage.play) { stage.play.state[id] = v; stage.wake(); } };
  onMount(() => { stage.dial = (id, v) => { values[id] = v; }; return () => { stage.dial = () => {}; }; });
  const apart = (a: Control, b: Control) => (a.until ?? 99) < (b.from ?? 0) || (b.until ?? 99) < (a.from ?? 0);
  const places = $derived(controls.reduce<Control[][]>((all, c) => { const p = all.find((q) => q.every((d) => apart(c, d))); if (p) p.push(c); else all.push([c]); return all; }, []));
  const on = (c: Control) => step >= (c.from ?? 0) && step <= (c.until ?? 99);
</script>

<div class="controls" class:pair={places.length > 1}>
  {#each places as place, i (i)}
    <div class="place">
    {#each place as c (c.id)}
    <div class="control" class:off={!on(c)} inert={!on(c)}>
      {#if c.kind === "slider"}
        <label for="c-{c.id}">{c.label}</label>
        <input id="c-{c.id}" type="range" min={c.min} max={c.max} step={c.step} value={values[c.id] ?? c.value} style:--at="{(((values[c.id] ?? c.value) - c.min) / (c.max - c.min)) * 100}%" aria-valuetext={c.show?.(values[c.id] ?? c.value)} oninput={(e) => set(c.id, Number(e.currentTarget.value))} />
        <output for="c-{c.id}">{c.show ? c.show(values[c.id] ?? c.value) : (values[c.id] ?? c.value)}</output>
      {:else if c.kind === "choice"}
        <Segmented options={c.options} value={values[c.id] ?? c.value} onchange={(v) => set(c.id, v)} label={c.label} />
      {:else if c.kind === "text"}
        <label class="sr-only" for="c-{c.id}">{c.label}</label>
        <input id="c-{c.id}" class="text" type="text" maxlength={c.max} placeholder={c.label} value={values[c.id] ?? c.value} autocomplete="off" autocapitalize="off" spellcheck="false" oninput={(e) => set(c.id, e.currentTarget.value)} />
      {:else}
        <button type="button" class="btn" onclick={() => set(c.id, (values[c.id] ?? 0) + 1)}>{c.label}</button>
      {/if}
    </div>
    {/each}
    </div>
  {/each}
</div>

<style>
  /* They stand on the bar at the foot (Topic.svelte), all as high as its buttons: --tall. */
  .controls { display: flex; align-items: center; justify-content: flex-end; gap: 12px; min-width: 0; }
  .place { display: grid; justify-items: end; align-items: center; min-width: 0; }
  /* The picture has to make room first; where the controls stand under it, it has further to go. */
  .control { grid-area: 1 / 1; display: flex; align-items: center; gap: var(--s3); min-width: 0; height: var(--tall); transition: opacity var(--in) var(--ease) 330ms; }
  @starting-style { .control { opacity: 0; } }
  .off { opacity: 0; transition-duration: var(--out); transition-delay: 0ms; }
  /* The ones a page leaves behind (Topic.svelte). */
  .controls:global(.ghost) .control { transition: none; }
  .control :global(.seg) { --glide-bg: var(--night); padding: 4px; background: var(--pane); }
  .control :global(.seg button) { height: calc(var(--tall) - 8px); padding: 0 calc(var(--label) * 1.1); }
  .control > .btn { height: var(--tall); border-radius: calc(var(--tall) / 2); }
  label { padding-left: 14px; color: var(--ink2); font: var(--type-control); white-space: nowrap; }
  output { min-width: 3.2em; color: var(--ink); font: var(--type-control); font-variant-numeric: tabular-nums; white-space: nowrap; }
  input[type="range"] { -webkit-appearance: none; appearance: none; width: clamp(110px, 16vw, 240px); height: var(--tall); margin: 0; background: transparent; cursor: pointer; touch-action: pan-y; }
  input[type="range"]::-webkit-slider-runnable-track { height: 6px; border-radius: 3px; background: linear-gradient(var(--night), var(--night)) 0 0 / var(--at) 100% no-repeat, var(--pane-2); }
  input[type="range"]::-moz-range-track { height: 6px; border-radius: 3px; background: linear-gradient(var(--night), var(--night)) 0 0 / var(--at) 100% no-repeat, var(--pane-2); }
  input[type="range"]::-webkit-slider-thumb { -webkit-appearance: none; width: 24px; height: 24px; margin-top: -9px; border: 0; border-radius: 50%; background: var(--night); transition: scale var(--fast) var(--ease); }
  input[type="range"]::-moz-range-thumb { width: 24px; height: 24px; border: 0; border-radius: 50%; background: var(--night); }
  input[type="range"]:active::-webkit-slider-thumb { scale: 1.12; }
  .text { width: min(340px, 30vw); height: var(--tall); padding: 0 var(--s5); border: 0; border-radius: var(--r-pill); background: var(--pane); font: 500 var(--label)/1.4 var(--text); }
  .text::placeholder { color: var(--ink3); }
  /* Over the way on, they are as wide as the bar. */
  @media (max-width: 1000px) {
    .controls { gap: 8px; }
    input[type="range"] { width: clamp(76px, 11vw, 110px); }
    output { min-width: 2.5em; }
    .control :global(.seg button) { padding: 0 13px; }
  }
  @media (max-width: 620px) and (min-aspect-ratio: 1/1) { .control :global(.seg button) { padding: 0 9px; } .pair output { display: none; } }
  /* On a phone on its side there is no room for the slider's name beside a choice. */
  @media (max-width: 720px) and (min-aspect-ratio: 1/1) { .pair label { position: absolute; width: 1px; height: 1px; padding: 0; overflow: hidden; clip-path: inset(50%); } }
  @media (max-aspect-ratio: 1/1), (max-width: 480px) {
    .controls { flex-direction: column; align-items: stretch; gap: 6px; }
    .place { justify-items: stretch; }
    .control { transition-delay: 460ms; }
    .off { transition-delay: 0ms; }
    .control :global(.seg) { display: flex; width: 100%; }
    .control :global(.seg button) { flex: 1 1 auto; padding: 0 8px; }
    .control > .btn, .text { width: 100%; }
    input[type="range"] { flex: 1; width: 0; min-width: 0; }
    output { padding-right: 10px; }
  }
</style>
