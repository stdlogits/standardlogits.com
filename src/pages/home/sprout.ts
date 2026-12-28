// Sprout: the seedling comes up under its name, and while the page goes on it grows into the branch with a leaf for every layer
// (the lights: src/engine/formations.ts). Beside the branch stands how many neurons there are of each kind.

import type { Scene } from "../../engine/play";
import { counts } from "../../topics/sprout/scene";

export default {
  draw(f, s) {
    counts(f, s, 1);
    f.part({ id: "sprout", x: s.w / 2, y: s.h / 2, w: s.w, h: s.h, round: 24, name: "Sprout", note: "Each of the 16 leaves is a layer.", to: "sprout" });
  },
} satisfies Scene;
