// The first picture of the home page is the aurora and nothing else.

import type { Scene } from "../engine/play";
import { glasses, looking } from "./glasses";

export default { get live() { return looking(); }, draw: glasses } satisfies Scene;
