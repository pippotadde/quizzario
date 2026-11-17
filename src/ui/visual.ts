// One entry point for the shared UI (quiz, theory, Corso, routes): a Fisica 2 figure id opens the figure engine,
// any other id the Reti scene engine, unchanged.
import type { SceneFocus } from "./scenes/types";
import { SCENES } from "./scenes/index";
import { openScene, scDock } from "./scenes/engine";
import { FIGURES } from "./figures/index";
import { figDock, openFigure } from "./figures/engine";

export const hasVisual = (id: string): boolean => !!(FIGURES[id] || SCENES[id]);
/** Word for the visual in buttons and labels: «Figura» (Fisica 2) or «Scena» (Reti). */
export const visualKind = (id: string): string => (FIGURES[id] ? "Figura" : "Scena");
export const visualTitle = (id: string): string => (FIGURES[id] || SCENES[id])?.title ?? "";
export function openVisual(id: string, step?: number, link?: SceneFocus | null, host?: HTMLElement | null): void {
  if (FIGURES[id]) openFigure(id, step, link, host); else openScene(id, step, link, host);
}
/** Puts a scene or figure borrowed by a chapter back in its overlay. */
export function visualDock(): void { scDock(); figDock(); }
