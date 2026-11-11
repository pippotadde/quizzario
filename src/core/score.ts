// Exam scoring: +1 right, −1/3 wrong, 0 blank. The real exam has 33 questions.
export const EXAM_QUESTIONS = 33;

export function score(n: number, right: number, wrong: number): { blank: number; pts: number } {
  return { blank: n - right - wrong, pts: right - wrong / 3 };
}

/** Points scaled to a 33-question exam. */
export const projectToExam = (pts: number, n: number): number => pts / n * EXAM_QUESTIONS;
