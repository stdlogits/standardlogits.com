// What the model says and what it does (src/topics/interpretability-for-safety), with another animal every few seconds: the
// reason it gives changes with the word, and what goes on inside stays what it was.

import type { Scene } from "../../engine/play";
import safety from "../../topics/interpretability-for-safety/scene";

const WHO = ["owl", "rabbit", "teacher"], STAY = 6.4;
export default {
  live: true,
  draw(f, s) { s.step = 1; s.state.who = WHO[s.still ? 0 : Math.floor(s.t / STAY) % WHO.length]; safety.draw(f, s); },
} satisfies Scene;
