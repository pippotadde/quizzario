// Content of each subject.
import type { ContentSource } from "../../shared/content-types";
import type { SubjectId } from "../../shared/subjects";
import { retiContent } from "./reti";
import { fisica2Content } from "./fisica2";

const CONTENT: Record<SubjectId, ContentSource> = { reti: retiContent, fisica2: fisica2Content };

export function contentFor(id: SubjectId): ContentSource {
  return CONTENT[id];
}

/** Whether the quizzes of this subject are available in this build (always true in the claude.ai build). */
export function hasContent(id: SubjectId): boolean {
  return id in CONTENT;
}
