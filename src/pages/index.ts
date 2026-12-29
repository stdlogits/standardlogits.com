// The pages' own code. That of the page which is opened comes with its HTML (scripts/site/prerender.mjs), the others' once
// the browser has nothing else to do.

import type { Component } from "svelte";
import type { Page } from "../lib/router.svelte";

type Kind = Exclude<Page["kind"], "missing">;
const FROM: Record<Kind, () => Promise<{ default: Component<any> }>> = { home: () => import("./Home.svelte"), topic: () => import("./Topic.svelte"), topics: () => import("./Topics.svelte"), contribute: () => import("./Contribute.svelte") };
/** Those that are here. A page is only gone to once it is (lib/router.svelte.ts). */
export const views = {} as Record<Kind, Component<any>>;
export const here = (kind: Page["kind"]) => kind === "missing" || kind in views;
export async function have(kind: Page["kind"]) { if (kind !== "missing" && !views[kind]) views[kind] = (await FROM[kind]()).default; }
export const all = () => Promise.all((Object.keys(FROM) as Kind[]).map(have));
