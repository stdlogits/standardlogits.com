// What a topic is made of. A topic is a folder in src/topics: topic.ts holds its words, scene.ts its picture.

import type { Scene } from "../engine/play";

export type Group = "model" | "atomistic" | "attention" | "lenses" | "mechanistic" | "safety" | "tools";
export interface Symbols { tex: string; says: string }
export interface Source { title: string; href: string; by: string; year: number }
export interface Topic {
  slug: string;
  title: string;
  /** A shorter name, for where the whole one has no room. */
  short?: string;
  group: Group;
  /** What it is, in one short line. It stands under the name on the first step. */
  says: string;
  /** Other names and questions that should find it. */
  asks: string[];
  /** The picture's steps after the first, one line each: a short sentence, 60 characters at most, that takes the place of `says` under the name. What each line means, in a paragraph of 65 to 95 words, is in tell.json beside this file: one for `says` and one for each step. */
  steps: string[];
  /** The same in symbols, step by step: a line of maths (see lib/maths.ts for what it may contain) and what it says. It stands under the step's paragraph (tell.json). null: the line before still holds. */
  symbols?: (Symbols | null)[];
  /** Where to go and look for oneself, called by the place's name. The first stands on the page, the others under Sources. */
  explore?: { label: string; href: string }[];
  /** The papers and posts it comes from, the one that introduced it first. */
  sources?: Source[];
  /** The topics around it. */
  near?: string[];
  /** The topic it is a part of. */
  up?: string;
  scene: () => Promise<{ default: Scene }>;
}

/** The line under a topic's name, step by step. */
export const lines = (t: Pick<Topic, "says" | "steps">) => [t.says, ...t.steps];

export const GROUPS: { id: Group; title: string; hub: string }[] = [
  { id: "model", title: "The model", hub: "transformer" },
  { id: "atomistic", title: "Atomistic interpretability", hub: "atomistic-interpretability" },
  { id: "attention", title: "Attention neurons", hub: "attention-neurons" },
  { id: "lenses", title: "Lenses", hub: "lens" },
  { id: "mechanistic", title: "Other methods", hub: "mechanistic-interpretability" },
  { id: "safety", title: "Safety", hub: "interpretability-for-safety" },
  { id: "tools", title: "Models and tools", hub: "open-source" },
];
