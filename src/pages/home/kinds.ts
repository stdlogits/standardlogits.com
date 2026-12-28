// The model's neurons by their three kinds, and a glass that opens on one of each and says what it is about.

import { label } from "../../engine/kit";
import { smooth, thousands } from "../../engine/maths";
import type { Scene } from "../../engine/play";
import { stage } from "../../engine/stage.svelte";
import { find, KINDS, part } from "../../topics/atomistic-interpretability/scene";
import { kindsPlan, MANY } from "../../topics/atomistic-interpretability/plan";

export default {
  live: true,
  draw(f, s) {
    const all = kindsPlan(s.w, s.h, s.wide, s.small), come = s.still ? 1 : smooth((stage.tall * 0.78 - f.oy - all[0].y) / 60), since = s.to("since", come > 0.9 ? 1 : 0, 0.01) > 0.5 ? (s.state.t = (s.state.t ?? 0) + s.dt) : (s.state.t = 0);
    const stay = s.still ? 1 : smooth((f.oy + s.h - 0.4 * stage.tall) / (0.18 * stage.tall)); // they close before the lights go on
    KINDS.forEach((o, k) => {
      const at = all[k], near = s.at(o.to), on = s.still ? 1 : smooth((since - 0.5 - 0.75 * k) / 0.7) * stay;
      if (k === 2 && since > 0.2) part(f, s, at, (s.still ? 1 : smooth((since - 0.2) / 0.6)) * stay);
      find(f, s, `k${k}`, k, at, Math.min(at.d * [0.36, 0.42, 0.3][k], s.h * 0.3), on);
      const line = s.wide ? all[0].y + all[0].d / 2 : k ? all[2].y + all[2].d / 2 : all[0].y + all[0].d / 2, y = line + s.small * 1.7;
      label(f, `kl${k}`, o.name, at.x, y, s, { strong: true });
      label(f, `kn${k}`, k === 2 ? `${thousands(MANY[k])} each` : thousands(MANY[k]), at.x, y + s.big * 1.25, s);
      f.part({ id: o.to, x: at.x, y: at.y, w: at.d, h: at.d, round: k ? 14 : at.d / 2, name: o.name, note: o.note, to: o.to });
    });
  },
} satisfies Scene;
