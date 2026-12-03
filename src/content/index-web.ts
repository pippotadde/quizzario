// Content of each subject in the web build: downloaded after sign-in (main-web.ts), then set here.
// dev/vite-web.mjs puts this module in place of index.ts, so the bundle carries no content.
import type { ContentSource } from "../../shared/content-types";
import type { SubjectId } from "../../shared/subjects";

const CONTENT: Partial<Record<SubjectId, ContentSource>> = {};

export function setContent(id: SubjectId, src: ContentSource): void {
  CONTENT[id] = src;
}

export function contentFor(id: SubjectId): ContentSource {
  const c = CONTENT[id];
  if (!c) throw new Error("content not loaded: " + id);
  return c;
}

/** Whether this subject's content has been downloaded. */
export function hasContent(id: SubjectId): boolean {
  return id in CONTENT;
}
