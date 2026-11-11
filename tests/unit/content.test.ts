// Content consistency, without a browser. Scene steps and rendering are checked by the Playwright suite.
import { describe, expect, test } from "vitest";
import { bundledContent as C } from "../../src/content/bundled";
import type { Chapter, Checkpoint, CourseItem } from "../../shared/content-types";

const isChapter = (c: CourseItem): c is Chapter => "n" in c;
const isCheckpoint = (c: CourseItem): c is Checkpoint => "ck" in c;
const BY = new Map(C.quiz.map((q) => [q.n, q]));
const TOPIC_IDS = Object.keys(C.topics);

describe("quiz", () => {
  test("numbers are unique", () => {
    expect(BY.size).toBe(C.quiz.length);
  });

  test("every quiz is well formed", () => {
    const bad: string[] = [];
    for (const q of C.quiz) {
      const keys = Object.keys(q.o);
      if (!TOPIC_IDS.includes(q.t)) bad.push(`${q.n} topic ${q.t}`);
      if (!q.q.trim()) bad.push(`${q.n} empty question`);
      if (keys.length < 2 || keys.some((k) => !"ABCDE".includes(k))) bad.push(`${q.n} options ${keys}`);
      if (!keys.includes(q.a)) bad.push(`${q.n} answer ${q.a} not an option`);
      if (keys.some((k) => !q.x[k as keyof typeof q.x])) bad.push(`${q.n} missing why-text`);
      if (![0, 1, 2].includes(q.v)) bad.push(`${q.n} v ${q.v}`);
      if (!C.mappaTitles[q.mp]) bad.push(`${q.n} mappa ${q.mp}`);
      if (q.dup !== null && !BY.has(q.dup)) bad.push(`${q.n} dup ${q.dup}`);
      if (q.ng && (q.ng.length !== 2 || q.ng.some((s) => !s))) bad.push(`${q.n} ng`);
    }
    expect(bad).toEqual([]);
  });

  test("explanations have no colons (writing rule)", () => {
    const bad = C.quiz.filter((q) => [q.e, ...Object.values(q.x)].some((t) => /:(\s|$)/.test(t ?? ""))).map((q) => q.n);
    expect(bad).toEqual([]);
  });

  test("every layer colour belongs to a known topic", () => {
    expect(Object.keys(C.topicLayer).sort()).toEqual([...TOPIC_IDS].sort());
  });
});

describe("course", () => {
  const chapters = C.course.filter(isChapter);

  test("19 chapters numbered 1–19 in order, unique ids, known parts", () => {
    expect(chapters.map((c) => c.n)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
    expect(new Set(C.course.map((c) => c.id)).size).toBe(C.course.length);
    for (const c of C.course) expect(C.courseParts[c.part], c.id).toBeTruthy();
  });

  test("chapters point to existing Mappa pages, and each one has quizzes", () => {
    const bad: string[] = [];
    for (const c of chapters) {
      c.maps.forEach((m) => { if (!C.mappaTitles[m]) bad.push(`${c.id} map ${m}`); });
      const quizzes = C.quiz.filter((q) => !q.dup && (c.maps.includes(q.mp) || (C.sceneLinks[q.n] && c.scenes.includes(C.sceneLinks[q.n].id))));
      if (!quizzes.length) bad.push(`${c.id} no quizzes`);
      if (!c.body.length) bad.push(`${c.id} empty body`);
    }
    expect(bad).toEqual([]);
  });

  test("checkpoints ask for known topics", () => {
    for (const k of C.course.filter(isCheckpoint)) {
      expect(k.topics.every((t) => TOPIC_IDS.includes(t)), k.id).toBe(true);
      expect(k.k).toBeGreaterThan(0);
    }
  });
});

describe("scene links", () => {
  test("links and the no-scene list point to existing quizzes", () => {
    const bad = Object.keys(C.sceneLinks).map(Number).filter((n) => !BY.has(n));
    const todo = Object.values(C.sceneTodo).flatMap((o) => Object.values(o ?? {}).flat());
    expect(bad).toEqual([]);
    expect(todo.filter((n) => !BY.has(n))).toEqual([]);
  });
});
