// ContentSource of Reti for the claude.ai build: all content is bundled into the single file.
import type { ContentSource, Quiz } from "../../shared/content-types";
import quiz from "../../content/reti/quiz.json";
import { TOPICS, TL } from "../../content/reti/topics";
import { MPT } from "../../content/reti/mappa/pages";
import { CO_PARTS, COURSE } from "../../content/reti/course";
import { SCLINK, SCTODO } from "../../content/reti/scene-links";

export const retiContent: ContentSource = {
  quiz: quiz as Quiz[], // shape checked by tests/unit/content.test.ts
  topics: TOPICS,
  topicLayer: TL,
  mappaTitles: MPT,
  courseParts: CO_PARTS,
  course: COURSE,
  sceneLinks: SCLINK,
  sceneTodo: SCTODO,
};
