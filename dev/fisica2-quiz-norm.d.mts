// Types for dev/fisica2-quiz-norm.mjs (imported by the unit tests).
import type { Quiz } from "../shared/content-types";
export function norm(s: string): string;
export function answerKey(q: Pick<Quiz, "o" | "a">): string;
export function quizKey(q: Pick<Quiz, "q" | "o">): string;
export function similarity(a: string, b: string, min?: number): number;
export function numbersOf(s: string): string;
export function sameAnswer(p: Pick<Quiz, "o" | "a">, q: Pick<Quiz, "o" | "a">): boolean;
