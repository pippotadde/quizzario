// ContentSource of Fisica 2 for the claude.ai build. No Mappa; quizzes link to the figures through SCLINK.
import type { ContentSource, Quiz } from "../../shared/content-types";
import quiz from "../../content/fisica2/quiz.json";
import { TOPICS, TL, LEVELS } from "../../content/fisica2/topics";
import { CO_PARTS, COURSE } from "../../content/fisica2/course";
import { EXERCISES } from "../../content/fisica2/esercizi";
import { SCLINK, SCTODO } from "../../content/fisica2/scene-links";

export const fisica2Content: ContentSource = {
  quiz: quiz as Quiz[], // shape checked by tests/unit/content.test.ts
  topics: TOPICS,
  topicLayer: TL,
  levels: LEVELS,
  mappaTitles: {},
  courseParts: CO_PARTS,
  course: COURSE,
  sceneLinks: SCLINK,
  sceneTodo: SCTODO,
  exercises: EXERCISES,
};
