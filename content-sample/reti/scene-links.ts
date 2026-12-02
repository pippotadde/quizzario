// Sample links from a quiz to a step of an animated scene (SCLINK); SCTODO lists quizzes that need no scene.
import type { SceneLink, TopicId } from "../../shared/content-types";

export const SCLINK: Record<number, SceneLink> = {
  4: { id: "incaps", step: 1, hl: ["TCP"], note: "Segui il passo in cui il livello di trasporto mette la sua intestazione davanti ai dati dell'applicazione." },
  5: { id: "incaps", step: 2, hl: ["IP"], note: "Qui il livello di rete aggiunge gli indirizzi IP. Nota che la busta di trasporto resta intatta dentro." },
};
export const SCTODO: Partial<Record<TopicId, Record<string, number[]>>> = {
  T1: { "nessuna scena utile (definizioni)": [1, 2] },
  T2: {},
};
