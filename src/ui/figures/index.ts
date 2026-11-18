import type { FigDef } from "./types";
import { F03A } from "./f03a";
import { F03B } from "./f03b";
import { F04A } from "./f04a";
// Registry of the Fisica 2 figures, in the order of the course.

export const FIGURES: Record<string, FigDef> = { ...F03A, ...F03B, ...F04A };
