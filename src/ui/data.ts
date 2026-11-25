// Content and lookups shared by the screens.
import { contentFor } from "../content";
import type { Chapter, CourseItem, Quiz } from "../../shared/content-types";
import { findTheory, type Theory } from "../core/theory";
import { SUBJECT } from "./subject";

const CONTENT = contentFor(SUBJECT.id);

export const QUIZ = CONTENT.quiz;
export const { topics: TOPICS, topicLayer: TL, levels: SUBJ_LEVELS } = CONTENT;
export const BY: Record<string, Quiz> = Object.fromEntries(QUIZ.map(q => [q.n, q]));

/* collegamenti quiz → scena (fase 3 li estenderà a tutti i quiz) */
export const { sceneLinks: SCLINK, sceneTodo: SCTODO } = CONTENT;
QUIZ.forEach(q => { if (SCLINK[q.n]) q.sc = SCLINK[q.n]; else if (q.dup && SCLINK[q.dup]) q.sc = SCLINK[q.dup]; });
/* ---------- corso ----------
   COURSE is the ordered list of chapters and checkpoints. A chapter with `body` is ready; without it, it is listed as "in preparazione".
   Blocks in body: ["h", title] section · ["p", md] · ["def", term, md] · ["ul", [md]] · ["trap"|"warn", md] · ["tip", md | [md]]
   ["f", formula, caption] · ["tbl", [head], [[cells]]] · ["scene", id, step, opt|null, caption]. md = text with **bold**.
   Chapter quizzes = quizzes whose Mappa card is in `maps` or whose scene is in `scenes`. Progress: S.cs = {id: timestamp}. */
export const { courseParts: CO_PARTS, course: COURSE } = CONTENT;
export const CO_BY: Record<string, CourseItem> = Object.fromEntries(COURSE.map(c => [c.id, c]));
export const CO_CHAPTERS = COURSE.filter((c): c is Chapter => "n" in c && !!c.n);
/** Course section (or chapter) explaining each quiz, computed once (6.6c theory, 6.6e "Prova subito"). */
const THEORY = new Map<number, Theory | null>();
export function quizTheory(q: Quiz): Theory | null {
  if (!THEORY.has(q.n)) THEORY.set(q.n, findTheory(q, COURSE));
  return THEORY.get(q.n)!;
}
/** Class exercises (Fisica 2); the same array as the content's, so a test can add a fixture at run time. */
export const EXERCISES = CONTENT.exercises ?? [];
