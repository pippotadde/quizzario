// ContentSource for the claude.ai build: all content is bundled into the single file.
import type { ContentSource, Quiz } from "../../shared/content-types";
import quiz from "../../content/quiz.json";
import { TOPICS, TL } from "../../content/topics";
import { MPT } from "../../content/mappa/pages";
import { CO_PARTS, COURSE } from "../../content/course";
import { SCLINK, SCTODO } from "../../content/scene-links";

export const bundledContent: ContentSource = {
  quiz: quiz as Quiz[], // shape checked by tests/unit/content.test.ts
  topics: TOPICS,
  topicLayer: TL,
  mappaTitles: MPT,
  courseParts: CO_PARTS,
  course: COURSE,
  sceneLinks: SCLINK,
  sceneTodo: SCTODO,
};
