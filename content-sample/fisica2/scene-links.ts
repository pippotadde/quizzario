// Sample links from a quiz to a step of a figure (SCLINK); SCTODO lists quizzes that need no figure.
import type { SceneLink, TopicId } from "../../shared/content-types";

export const SCLINK: Record<number, SceneLink> = {
  7: { id: "f01Linee", step: 1, hl: [], note: "Osserva dove le linee si addensano e dove si diradano. La loro densità racconta quanto è intenso il campo." },
};
export const SCTODO: Partial<Record<TopicId, Record<string, number[]>>> = {
  F1: { "nessuna figura utile (calcoli)": [3, 4] },
};
