// Pure logic of the app (src/core, shared/state), without a browser.
import { describe, expect, test } from "vitest";
import { contentFor } from "../../src/content";
import type { Quiz } from "../../shared/content-types";
import type { HistEntry } from "../../shared/state";
import { shuffle, type Rng } from "../../src/core/random";
import { pool } from "../../src/core/pool";
import { challengePick } from "../../src/core/challenge";
import { EXAM_QUESTIONS, projectToExam, score } from "../../src/core/score";

const C = contentFor("reti");

/** Deterministic rng (mulberry32). */
function seeded(seed: number): Rng {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const DAY = 864e5;
const NOW = Date.UTC(2026, 10, 11);

describe("shuffle", () => {
  test("returns a permutation and leaves the input alone", () => {
    const a = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(a, seeded(1));
    expect(a).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
    expect([...out].sort((x, y) => x - y)).toEqual(a);
  });
  test("is deterministic with the same rng", () => {
    expect(shuffle(C.quiz, seeded(7))).toEqual(shuffle(C.quiz, seeded(7)));
  });
});

describe("pool", () => {
  const q = (n: number, extra: Partial<Quiz>) => ({ ...C.quiz[0], n, dup: null, v: 0, sim: 0, ...extra }) as Quiz;
  const list = [q(1, {}), q(2, { dup: 1 }), q(3, { v: 1 }), q(4, { sim: 2 }), q(5, { v: 2, sim: 1 })];
  const ns = (l: Quiz[]) => l.map((x) => x.n);
  test("never includes duplicates", () => {
    expect(ns(pool(list, { onlyVer: false, keepSim: false }))).toEqual([1, 3, 4, 5]);
  });
  test("onlyVer keeps verified answers only", () => {
    expect(ns(pool(list, { onlyVer: true, keepSim: false }))).toEqual([1, 4]);
  });
  test("keepSim leaves out simulation quizzes", () => {
    expect(ns(pool(list, { onlyVer: false, keepSim: true }))).toEqual([1, 3]);
  });
  test("extra filter applies on top", () => {
    expect(ns(pool(list, { onlyVer: false, keepSim: false }, (x) => x.n > 3))).toEqual([4, 5]);
  });
});

describe("score", () => {
  test("+1 right, -1/3 wrong, 0 blank", () => {
    expect(score(10, 6, 3)).toEqual({ blank: 1, pts: 5 });
    expect(score(33, 0, 0)).toEqual({ blank: 33, pts: 0 });
  });
  test("projects to a 33-question exam", () => {
    expect(EXAM_QUESTIONS).toBe(33);
    expect(projectToExam(5, 10)).toBeCloseTo(16.5);
    expect(projectToExam(33, 33)).toBe(33);
  });
});

describe("challengePick", () => {
  const all = pool(C.quiz, { onlyVer: false, keepSim: false });
  // a third weak, a third due for review, a third never seen
  const h = new Map<number, HistEntry>();
  all.forEach((q, i) => {
    if (i % 3 === 0) h.set(q.n, { ok: 0, ko: 1, last: "ko", at: NOW - DAY });
    else if (i % 3 === 1) h.set(q.n, { ok: 1, ko: 0, last: "ok", at: NOW - 2 * DAY });
  });
  const hist = (n: number) => h.get(n);
  const kind = (n: number) => { const e = h.get(n); return !e ? "new" : e.last === "ko" ? "weak" : "due"; };

  test("mix is 50% weak, 30% due, 20% new", () => {
    const out = challengePick(all, 10, hist, NOW, seeded(3));
    expect(out).toHaveLength(10);
    expect(out.mix).toEqual({ weak: 5, due: 3, new: 2 });
    expect(out.filter((q) => kind(q.n) === "weak")).toHaveLength(5);
    expect(new Set(out.map((q) => q.n)).size).toBe(10);
  });

  test("at most max(3, 30%) from one topic", () => {
    for (const k of [10, 20, 33]) {
      const out = challengePick(all, k, hist, NOW, seeded(k));
      const per: Record<string, number> = {};
      for (const q of out) per[q.t] = (per[q.t] || 0) + 1;
      expect(Math.max(...Object.values(per))).toBeLessThanOrEqual(Math.max(3, Math.ceil(k * 0.3)));
    }
  });

  test("is deterministic with fixed rng and time", () => {
    const a = challengePick(all, 20, hist, NOW, seeded(9)).map((q) => q.n);
    const b = challengePick(all, 20, hist, NOW, seeded(9)).map((q) => q.n);
    expect(a).toEqual(b);
  });

  test("quizzes not yet due come last", () => {
    const early = new Map<number, HistEntry>();
    all.forEach((q, i) => early.set(q.n, i < 20 ? { ok: 0, ko: 1, last: "ko", at: NOW } : { ok: 1, ko: 0, last: "ok", at: NOW }));
    const out = challengePick(all, 10, (n) => early.get(n), NOW, seeded(4));
    expect(out.every((q) => early.get(q.n)!.last === "ko")).toBe(true);
  });

  test("short groups are filled by the others", () => {
    const out = challengePick(all, 10, () => undefined, NOW, seeded(5));
    expect(out.mix).toEqual({ weak: 0, due: 0, new: 10 });
  });

  test("drops the topic cap when there are too few topics", () => {
    const t = all[0].t, one = all.filter((q) => q.t === t);
    const k = Math.min(10, one.length);
    expect(challengePick(one, k, () => undefined, NOW, seeded(6))).toHaveLength(k);
  });
});
