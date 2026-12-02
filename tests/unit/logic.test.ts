// Pure logic of the app (src/core, shared/state), without a browser.
import { describe, expect, test } from "vitest";
import { contentFor } from "../../src/content";
import type { Quiz } from "../../shared/content-types";
import type { HistEntry } from "../../shared/state";
import { shuffle, type Rng } from "../../src/core/random";
import { pool } from "../../src/core/pool";
import { challengePick } from "../../src/core/challenge";
import { EXAM_QUESTIONS, examPick, projectToExam, score, scoreWith } from "../../src/core/score";
import { SUBJECTS } from "../../shared/subjects";
import { IS_SAMPLE } from "./content-mode";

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

describe("scoreWith (exam rules per subject)", () => {
  const F2 = SUBJECTS.fisica2.exam, RETI = SUBJECTS.reti.exam;
  test("Fisica 2: +2 right, -0.67 wrong, pass above 14.5", () => {
    const a = scoreWith(F2, 15, 8, 7);
    expect(a.blank).toBe(0); expect(a.pts).toBeCloseTo(11.31, 10); expect(a.passed).toBe(false);
    const b = scoreWith(F2, 15, 8, 0);
    expect(b.blank).toBe(7); expect(b.pts).toBeCloseTo(16, 10); expect(b.passed).toBe(true);
    const c = scoreWith(F2, 15, 7, 1);
    expect(c.blank).toBe(7); expect(c.pts).toBeCloseTo(13.33, 10); expect(c.passed).toBe(false);
  });
  test("Reti rules give the same numbers as score, with no pass mark", () => {
    for (const [n, g, w] of [[10, 6, 3], [33, 0, 0], [33, 20, 9], [27, 13, 14]]) {
      const r = scoreWith(RETI, n, g, w), s = score(n, g, w);
      expect(r.blank).toBe(s.blank); expect(r.pts).toBeCloseTo(s.pts, 10); expect(r.passed).toBeNull();
    }
  });
});

describe("examPick", () => {
  const F2 = SUBJECTS.fisica2.exam;
  const mk = (n: number, v: 0 | 1 | 2) => ({ n, t: "F3", q: "q" + n, o: { A: "a", B: "b" }, a: "A", v, c: "", e: "", dup: null, sim: 0, x: {}, mp: "" }) as unknown as Quiz;
  test("3 verified + 2 unverified: the 3 verified, with the availability text", () => {
    const fx = [mk(1, 0), mk(2, 2), mk(3, 0), mk(4, 1), mk(5, 0)];
    const { list, note } = examPick(fx, F2, seeded(3));
    expect(list.map(q => q.n).sort()).toEqual([1, 3, 5]);
    expect(note).toBe("3 domande verificate disponibili su 15");
  });
  test("no verified quiz: empty list and a clear message", () => {
    const { list, note } = examPick([mk(1, 2), mk(2, 1)], F2, seeded(1));
    expect(list).toEqual([]);
    expect(note).toBe("Nessuna domanda verificata disponibile");
  });
  test("more verified than the exam asks: a random pick of rules.questions, no duplicates", () => {
    const fx = Array.from({ length: 40 }, (_, i) => mk(i + 1, 0)).concat([{ ...mk(41, 0), dup: 1 } as Quiz]);
    const { list, note } = examPick(fx, F2, seeded(7));
    expect(list).toHaveLength(15);
    expect(new Set(list.map(q => q.n)).size).toBe(15);
    expect(list.some(q => q.n === 41)).toBe(false);
    expect(note).toBe("15 domande estratte a caso tra 40 verificate");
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

  test.skipIf(IS_SAMPLE)("mix is 50% weak, 30% due, 20% new", () => {
    const out = challengePick(all, 10, hist, NOW, seeded(3));
    expect(out).toHaveLength(10);
    expect(out.mix).toEqual({ weak: 5, due: 3, new: 2 });
    expect(out.filter((q) => kind(q.n) === "weak")).toHaveLength(5);
    expect(new Set(out.map((q) => q.n)).size).toBe(10);
  });

  test.skipIf(IS_SAMPLE)("at most max(3, 30%) from one topic", () => {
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

  test.skipIf(IS_SAMPLE)("short groups are filled by the others", () => {
    const out = challengePick(all, 10, () => undefined, NOW, seeded(5));
    expect(out.mix).toEqual({ weak: 0, due: 0, new: 10 });
  });

  test("drops the topic cap when there are too few topics", () => {
    const t = all[0].t, one = all.filter((q) => q.t === t);
    const k = Math.min(10, one.length);
    expect(challengePick(one, k, () => undefined, NOW, seeded(6))).toHaveLength(k);
  });
});
