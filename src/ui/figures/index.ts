import type { FigDef } from "./types";
import { F01 } from "./f01";
import { F02 } from "./f02";
import { F03A } from "./f03a";
import { F03B } from "./f03b";
import { F04A } from "./f04a";
import { F04B } from "./f04b";
import { F05A } from "./f05a";
import { F05B } from "./f05b";
import { F06A } from "./f06a";
import { F06B } from "./f06b";
// Registry of the Fisica 2 figures, in the order of the course.

export const FIGURES: Record<string, FigDef> = { ...F01, ...F02, ...F03A, ...F03B, ...F04A, ...F04B, ...F05A, ...F05B, ...F06A, ...F06B };
