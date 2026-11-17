// Data model of the Fisica 2 figures, as read by the figure engine (engine.ts).
import type { SceneOpt } from "../../../shared/content-types";
import type { SceneFocus, SceneVar } from "../scenes/types";

/** Slider values of the open figure, by key. */
export type FigVals = Record<string, number>;

/** A slider: value key, label, min, max, step, default. */
export type FigCtl = [key: string, label: string, min: number, max: number, step: number, def: number];

export interface FigStep {
  title: string;
  /** Caption; "|" separates paragraphs, **bold** and converted math allowed. */
  text: string;
  /** Inner SVG of a viewBox="0 0 360 310"; colours only from CSS variables (phys.ts helpers). */
  draw(v: FigVals): string;
  /** Sliders shown in this step (a key keeps its value across steps). */
  ctl?: FigCtl[];
}

/** What the engine draws: a figure with its options already applied. */
export interface ResolvedFigure {
  id: string;
  title: string;
  sub: string;
  /** Small label over the title (default «Figura»). */
  tag?: string;
  steps: FigStep[];
  vars?: SceneVar[];
  opt?: SceneOpt;
}

/** A figure with variants (same switches as the Reti scenes): build() makes the steps for the chosen options. */
export interface BuildableFigure {
  id: string;
  title: string;
  sub: string;
  tag?: string;
  vars: SceneVar[];
  def: SceneOpt;
  build(o: SceneOpt): FigStep[];
}

export type FigDef = ResolvedFigure | BuildableFigure;

/** State of the open figure. */
export interface FigState {
  fg: ResolvedFigure;
  i: number;
  vals: FigVals;
  link: SceneFocus | null;
}
