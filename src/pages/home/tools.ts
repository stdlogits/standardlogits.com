// Our model and our two tools, as marks made of the model's lights, and what each is for.

import { label, para } from "../../engine/kit";
import type { Scene } from "../../engine/play";
import { marksPlan } from "../../topics/open-source/plan";
import drowse from "../../topics/drowse/topic";
import lens from "../../topics/neuron-lens/topic";
import sprout from "../../topics/sprout/topic";

export default {
  draw(f, s) {
    marksPlan(s.w, s.h, s.wide).forEach((m, i) => {
      const t = [sprout, lens, drowse][i], says = i ? t.says : "Our language model with public weights.", name = s.wide ? m.ny + s.big * 1.2 : m.ny - s.small * 1.35, w = s.wide ? s.w * 0.25 : s.w - m.nx;
      label(f, `t-${t.slug}`, t.title, m.nx, name, s, { strong: true, opens: true, align: s.wide ? 0 : -1 });
      para(f, `s-${t.slug}`, says, m.nx, name + s.big * 0.85, w, { size: s.small, tone: "ink2", align: s.wide ? 0 : -1, leading: 1.36, even: true });
      if (s.wide) f.part({ id: t.slug, x: m.x, y: m.y + s.big * 1.6, w: Math.max(m.d * 1.1, w), h: m.d + s.big * 4.2, round: 20, name: t.title, note: says, to: t.slug });
      else f.part({ id: t.slug, x: s.w / 2, y: m.y, w: s.w, h: s.h / 3 - 6, round: 20, name: t.title, note: says, to: t.slug });
    });
  },
} satisfies Scene;
