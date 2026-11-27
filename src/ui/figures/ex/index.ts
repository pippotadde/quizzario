// Registry of the exercise figures (Fisica 2 class exercises): Exercise.fig is a key of EX_FIGS.
import { FIGS_E32 } from "./e32";
import { FIGS_E42 } from "./e42";
import { FIGS_E52 } from "./e52";
import { FIGS_E62 } from "./e62";

export const EX_FIGS: Record<string, { svg: () => string; cap: string }> = { ...FIGS_E32, ...FIGS_E42, ...FIGS_E52, ...FIGS_E62 };
