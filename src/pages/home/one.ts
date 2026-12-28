// One attention neuron at work (src/topics/attention-neurons): what the model says after “Dallas is”, with the neuron of another
// state in the place of Texas every few seconds. A press on a state puts that one there, and then they stay as they are.

import type { Scene } from "../../engine/play";
import neurons from "../../topics/attention-neurons/scene";

const TURN = ["TX", "GA", "CA", "AZ", "MA", "HI"], STAY = 3.6;
export default {
  live: true,
  draw(f, s) {
    if (s.step !== 3) { s.settle(3); s.state.tile = s.state.auto = "TX"; }
    if (s.state.tile !== s.state.auto) s.state.held = true;
    if (!s.still && !s.away && !s.state.held && !s.near) { s.state.since = (s.state.since ?? 0) + s.dt; s.state.tile = s.state.auto = TURN[Math.floor(s.state.since / STAY) % TURN.length]; }
    neurons.draw(f, s);
  },
} satisfies Scene;
