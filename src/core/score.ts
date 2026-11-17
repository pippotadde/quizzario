// Exam scoring. Reti: +1 right, −1/3 wrong, 0 blank; the real exam has 33 questions.
// Other subjects use their own ExamRules (shared/subjects.ts) through scoreWith and examPick.
import type { Quiz } from "../../shared/content-types";
import type { ExamRules } from "../../shared/subjects";
import { shuffle, type Rng } from "./random";

export const EXAM_QUESTIONS = 33;

export function score(n: number, right: number, wrong: number): { blank: number; pts: number } {
  return { blank: n - right - wrong, pts: right - wrong / 3 };
}

/** Points scaled to a 33-question exam. */
export const projectToExam = (pts: number, n: number): number => pts / n * EXAM_QUESTIONS;

/** Score with a subject's rules; passed is null when the rules set no pass mark. */
export function scoreWith(r: ExamRules, n: number, right: number, wrong: number): { blank: number; pts: number; passed: boolean | null } {
  const blank = n - right - wrong, pts = right * r.right + wrong * r.wrong + blank * r.blank;
  return { blank, pts, passed: r.pass === null ? null : pts > r.pass };
}

/** Exam simulation pick: min(r.questions, verified) random quizzes with a verified answer (v 0, no duplicates),
    plus the line that tells how many were available. An empty list means the simulation cannot start. */
export function examPick(quiz: readonly Quiz[], r: ExamRules, rng: Rng = Math.random): { list: Quiz[]; note: string } {
  const ver = quiz.filter(q => q.v === 0 && !q.dup);
  const list = shuffle(ver, rng).slice(0, r.questions);
  const note = !ver.length ? "Nessuna domanda verificata disponibile"
    : ver.length >= r.questions ? `${r.questions} domande estratte a caso tra ${ver.length} verificate`
    : `${ver.length} ${ver.length === 1 ? "domanda verificata disponibile" : "domande verificate disponibili"} su ${r.questions}`;
  return { list, note };
}
