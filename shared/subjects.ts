// Subjects of the app: identity, storage names and exam rules. Data only: no logic here.

export type SubjectId = "reti" | "fisica2";

/** Exam simulation rules: points per right / wrong / blank answer, pass mark (null = none set). */
export interface ExamRules { questions: number; minutes: number; right: number; wrong: number; blank: number; pass: number | null; }

export interface Subject {
  id: SubjectId;
  name: string;
  /** localStorage key of the saved state S. */
  storageKey: string;
  /** claude.ai document name: data/users/<id>/<remoteDoc>. */
  remoteDoc: string;
  /** "app" field of an exported progress file. */
  exportTag: string;
  exam: ExamRules;
  hasMappa: boolean;
  /** Class exercises tab. */
  hasExercises: boolean;
}

export const SUBJECTS: Record<SubjectId, Subject> = {
  // Reti keeps the storage names it had before subjects existed. exam is only read for the shared UI texts and
  // Oggi/Quiz labels: Reti keeps its own SIM1-3 path (27 quizzes in a 50′ countdown; the real exam scores 33 questions).
  reti: {
    id: "reti", name: "Reti", storageKey: "quizReti.v1", remoteDoc: "quizRetiProgress", exportTag: "quizReti",
    exam: { questions: 33, minutes: 50, right: 1, wrong: -1 / 3, blank: 0, pass: null }, hasMappa: true, hasExercises: false,
  },
  fisica2: {
    id: "fisica2", name: "Fisica 2", storageKey: "quizFis2.v1", remoteDoc: "quizFis2Progress", exportTag: "quizFis2",
    exam: { questions: 15, minutes: 30, right: 2, wrong: -0.67, blank: 0, pass: 14.5 }, hasMappa: false, hasExercises: true,
  },
};

export function isSubjectId(x: unknown): x is SubjectId {
  return typeof x === "string" && Object.prototype.hasOwnProperty.call(SUBJECTS, x);
}
