// Saved state S version 2 (shared/state.ts): merge properties, reset, migration from version 1.
import { describe, expect, test } from "vitest";
import fc from "fast-check";
import {
  LEGACY, MAX_SESSIONS, S_VER, addSession, defaultState, histView, legacySessionId, mergeState, migrate, recordAnswer,
  resetProgress, sameState, sessionList, setExercise, setPrefs, setReport, setSaved, type State,
} from "../../shared/state";
import fixture from "./fixtures/state-v1.json";

const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x));
const T0 = 1762800000000;

/* ---------- random states for the properties ---------- */
const device = fc.constantFrom("A", "B", "C", LEGACY);
const quizKey = fc.constantFrom("1", "2", "3", "4", "5", "6");
const small = fc.nat({ max: 5 });
const stamp = { v: small, d: device };
const arbState: fc.Arbitrary<State> = fc.record({
  ver: fc.constant(S_VER as 2),
  epoch: fc.nat({ max: 2 }),
  h: fc.dictionary(quizKey, fc.record({
    n: fc.dictionary(device, fc.record({ ok: small, ko: small })),
    last: fc.record({ r: fc.constantFrom("ok" as const, "ko" as const), at: fc.nat({ max: 9 }), ...stamp }),
  })),
  sessions: fc.array(fc.record({
    id: fc.constantFrom("s1", "s2", "s3", "s4", "s5"), at: fc.nat({ max: 9 }), label: fc.constantFrom("Quiz a caso", "SIM1"),
    sim: fc.constantFrom(0, 1, "corso" as const), n: small, g: small, w: small, b: small, pts: small, min: small,
  }), { maxLength: 6 }).map(l => Object.fromEntries(l.map(x => [x.id, x]))),
  cs: fc.dictionary(fc.constantFrom("c01", "c02", "c06"), fc.nat({ max: 9 })),
  ms: fc.dictionary(fc.constantFrom("osi", "tcp"), fc.nat({ max: 9 })),
  sv: fc.dictionary(quizKey, fc.record({ on: fc.boolean(), ...stamp })),
  rp: fc.dictionary(quizKey, fc.record({ k: fc.constantFrom("" as const, "err" as const, "unclear" as const), note: fc.constantFrom("", "B è giusta"), at: fc.nat({ max: 9 }), ...stamp })),
  ex: fc.dictionary(fc.constantFrom("1.2", "3.5", "7.10"), fc.record({ r: fc.constantFrom("" as const, "solo" as const, "aiuto" as const, "rifare" as const), at: fc.nat({ max: 9 }), ...stamp })),
  prefs: fc.record({
    count: fc.constantFrom(10, 20, 33), onlyVer: fc.boolean(), keepSim: fc.boolean(),
    theme: fc.constantFrom("auto" as const, "light" as const, "dark" as const), easy: fc.boolean(), ...stamp,
  }),
}).map(s => migrate(s)); // normalised, as every state the app merges

const RUNS = { numRuns: 300 };

describe("mergeState: properties (ARCHITECTURE.md §6)", () => {
  test("idempotent: merge(a, a) = a", () => {
    fc.assert(fc.property(arbState, a => { expect(mergeState(a, a)).toEqual(a); }), RUNS);
  });
  test("absorbing: merge(merge(a, b), b) = merge(a, b)", () => {
    fc.assert(fc.property(arbState, arbState, (a, b) => {
      const ab = mergeState(a, b);
      expect(mergeState(ab, b)).toEqual(ab);
    }), RUNS);
  });
  test("commutative: merge(a, b) = merge(b, a)", () => {
    fc.assert(fc.property(arbState, arbState, (a, b) => { expect(mergeState(a, b)).toEqual(mergeState(b, a)); }), RUNS);
  });
  test("associative: merge(merge(a, b), c) = merge(a, merge(b, c))", () => {
    fc.assert(fc.property(arbState, arbState, arbState, (a, b, c) => {
      expect(mergeState(mergeState(a, b), c)).toEqual(mergeState(a, mergeState(b, c)));
    }), RUNS);
  });
  test("migrate is idempotent and keeps a valid state as it is", () => {
    fc.assert(fc.property(arbState, a => { expect(migrate(a)).toEqual(a); expect(migrate(clone(a))).toEqual(a); }), RUNS);
  });
  test("no answer lost: at equal epoch the totals are the sum of every device's answers", () => {
    const answers = fc.array(fc.tuple(quizKey, fc.boolean()), { maxLength: 15 });
    fc.assert(fc.property(answers, answers, answers, (pa, pb, pc) => {
      const base = migrate(fixture), devs: [string, [string, boolean][]][] = [["A", pa], ["B", pb], ["C", pc]];
      const copies = devs.map(([d, list]) => {
        const s = clone(base);
        list.forEach(([q, ok], i) => recordAnswer(s, q, ok, d, T0 + i));
        return s;
      });
      const m = mergeState(mergeState(copies[0], copies[2]), copies[1]);
      for (const q of new Set([...Object.keys(base.h), ...pa.concat(pb, pc).map(x => x[0])])) {
        const before = histView(base, q), given = devs.flatMap(([, l]) => l).filter(x => x[0] === q);
        const ok = (before?.ok ?? 0) + given.filter(x => x[1]).length, ko = (before?.ko ?? 0) + given.filter(x => !x[1]).length;
        expect(histView(m, q)).toMatchObject({ ok, ko });
      }
    }), { numRuns: 200 });
  });
});

describe("mergeState: cases", () => {
  test("the same quiz answered on phone and PC before syncing keeps both counts", () => {
    const phone = defaultState(), pc = defaultState();
    recordAnswer(phone, 5, true, "phone", T0);
    recordAnswer(phone, 5, false, "phone", T0 + 1);
    recordAnswer(pc, 5, true, "pc", T0 + 2);
    const m = mergeState(phone, pc);
    expect(histView(m, 5)).toEqual({ ok: 2, ko: 1, last: "ko", at: T0 + 1 }); // phone is at version 2, pc at 1
  });

  test("latest answer: higher version wins, not the clock", () => {
    const a = defaultState();
    recordAnswer(a, 7, false, "A", T0);
    const b = clone(a);
    recordAnswer(b, 7, true, "B", T0 - 999999); // B's clock is behind, but it saw A's answer first
    expect(histView(mergeState(a, b), 7)?.last).toBe("ok");
    expect(histView(mergeState(b, a), 7)?.last).toBe("ok");
  });

  test("the same PUT twice and repeated syncs never double anything", () => {
    const a = migrate(fixture), b = clone(a);
    recordAnswer(b, 3, true, "B", T0);
    addSession(b, { at: T0, label: "Quiz a caso", sim: 0, n: 10, g: 5, w: 3, b: 2, pts: 4, min: 3 }, "B-1");
    let m = mergeState(a, b);
    for (let i = 0; i < 3; i++) m = mergeState(mergeState(m, b), a);
    expect(histView(m, 3)?.ok).toBe(3);
    expect(sessionList(m)).toHaveLength(3);
  });

  test("sessions: union by id, time order, last 200 kept", () => {
    const a = defaultState();
    for (let i = 0; i < 250; i++) addSession(a, { at: 1000 - i, label: "x", sim: 0, n: 1, g: 1, w: 0, b: 0, pts: 1, min: 1 }, "s" + i);
    expect(Object.keys(a.sessions)).toHaveLength(MAX_SESSIONS);
    const list = sessionList(a);
    expect(list[0].at).toBe(1000 - 199);
    expect(list.map(x => x.at)).toEqual([...list.map(x => x.at)].sort((x, y) => x - y));
    expect(Object.keys(mergeState(a, defaultState()).sessions)).toHaveLength(MAX_SESSIONS);
  });

  test("chapters and Mappa pages: union, first time kept", () => {
    const a = defaultState(), b = defaultState();
    a.cs = { c01: 5, c06: 9 }; b.cs = { c06: 3, c07: 7 };
    a.ms = { osi: 4 }; b.ms = { tcp: 1 };
    const m = mergeState(a, b);
    expect(m.cs).toEqual({ c01: 5, c06: 3, c07: 7 });
    expect(m.ms).toEqual({ osi: 4, tcp: 1 });
  });

  test("saved quizzes and preferences: the later change wins", () => {
    const a = migrate(fixture), b = clone(a);
    setSaved(b, 17, false, "B");
    setPrefs(a, { count: 33 }, "A");
    setPrefs(a, { theme: "light" }, "A");
    setPrefs(b, { count: 10 }, "B");
    const m = mergeState(a, b);
    expect(m.sv["17"].on).toBe(false);
    expect([m.prefs.count, m.prefs.theme]).toEqual([33, "light"]); // A made two changes, B one
  });

  test("the result shares no objects with the inputs", () => {
    const a = migrate(fixture), m = mergeState(a, defaultState());
    recordAnswer(m, 3, true, "X", T0);
    m.cs.c99 = 1;
    expect(a).toEqual(migrate(fixture));
  });
});

describe("reset with epoch", () => {
  const answered = (s: State, d: string, qs: number[]) => { qs.forEach((q, i) => recordAnswer(s, q, true, d, T0 + i)); return s; };

  test("a device behind cannot bring old answers back, in any order and any number of times", () => {
    const start = answered(migrate(fixture), "phone", [1, 2]);
    const phone = answered(clone(start), "phone", [8, 9]); // not synced yet
    const pc = clone(start);
    resetProgress(pc);
    addSession(pc, { at: T0, label: "dopo il reset", sim: 0, n: 1, g: 1, w: 0, b: 0, pts: 1, min: 1 }, "pc-1");
    answered(pc, "pc", [4]);
    for (const m of [mergeState(phone, pc), mergeState(pc, phone), mergeState(mergeState(pc, phone), phone)]) {
      expect(m.epoch).toBe(1);
      expect(Object.keys(m.h)).toEqual(["4"]);
      expect(sessionList(m).map(x => x.label)).toEqual(["dopo il reset"]);
      expect(m.cs).toEqual(start.cs); // chapters, Mappa, saved and preferences are kept
      expect(m.sv).toEqual(start.sv);
      expect(m.prefs).toEqual(start.prefs);
    }
  });

  test("after syncing the reset, answers given on both devices all stay", () => {
    const pc = migrate(fixture);
    resetProgress(pc);
    const phone = mergeState(migrate(fixture), pc);
    answered(pc, "pc", [1, 2]);
    answered(phone, "phone", [2, 3]);
    const m = mergeState(phone, pc);
    expect(Object.keys(m.h).sort()).toEqual(["1", "2", "3"]);
    expect(histView(m, 2)?.ok).toBe(2);
  });

  test("two devices resetting both reach the same epoch and merge normally", () => {
    const a = migrate(fixture), b = clone(a);
    resetProgress(a); resetProgress(b);
    answered(a, "A", [1]); answered(b, "B", [2]);
    const m = mergeState(a, b);
    expect(m.epoch).toBe(1);
    expect(Object.keys(m.h).sort()).toEqual(["1", "2"]);
  });
});

describe("migrate from version 1", () => {
  test("the fixture loses nothing", () => {
    const s = migrate(fixture);
    expect(s.ver).toBe(2);
    expect(s.epoch).toBe(0);
    for (const [q, e] of Object.entries(fixture.h)) expect(histView(s, q)).toEqual(e);
    expect(sessionList(s).map(({ id, ...x }) => { expect(id).toBe(legacySessionId(x.at, x.label)); return x; })).toEqual(fixture.sessions);
    expect(s.cs).toEqual(fixture.cs);
    expect(s.ms).toEqual(fixture.ms);
    expect(s.sv).toEqual({ 17: { on: true, v: 1, d: LEGACY }, 42: { on: false, v: 1, d: LEGACY } });
    expect(s.prefs).toEqual({ count: 20, onlyVer: true, keepSim: false, theme: "dark", easy: false, v: 1, d: LEGACY });
  });

  test("the same data converted on two devices merges without doubling", () => {
    const a = migrate(fixture), b = migrate(clone(fixture));
    expect(mergeState(a, b)).toEqual(a);
  });

  test("answers and sessions older than the last reset are dropped once", () => {
    const s = migrate({ ...fixture, reset: 1762800000000 });
    expect(Object.keys(s.h).sort()).toEqual(["151", "92"]);
    expect(sessionList(s).map(x => x.label)).toEqual(["Simulazione SIM1"]);
    expect(s.epoch).toBe(0);
  });

  test("version 0 and broken data become a valid state", () => {
    expect(migrate(null)).toEqual(defaultState());
    expect(migrate("x")).toEqual(defaultState());
    expect(migrate([1, 2])).toEqual(defaultState());
    const s = migrate({
      h: { 5: { ok: -2, ko: "x", last: "ko", at: 7 }, 6: null }, cs: "bad", ms: { a: "x", b: 2 },
      sessions: [{ at: "x" }, null, { at: 4, label: 9, sim: "corso" }], sv: { 1: { on: 1 } }, count: 0, theme: "pink",
    });
    expect(histView(s, 5)).toEqual({ ok: 0, ko: 0, last: "ko", at: 7 });
    expect(histView(s, 6)).toEqual({ ok: 0, ko: 0, last: "ok", at: 0 });
    expect(s.cs).toEqual({});
    expect(s.ms).toEqual({ b: 2 });
    expect(sessionList(s)).toEqual([{ id: legacySessionId(4, ""), at: 4, label: "", sim: "corso", n: 0, g: 0, w: 0, b: 0, pts: 0, min: 0 }]);
    expect(s.sv["1"].on).toBe(true);
    expect(s.prefs).toMatchObject({ count: 10, theme: "auto", v: 1 });
  });

  test("a copy mixed by an old version of the site keeps both kinds of answers", () => {
    const v2 = defaultState();
    recordAnswer(v2, 1, false, "A", T0);
    const mixed = { ...clone(v2), h: { ...clone(v2).h, 2: { ok: 1, ko: 0, last: "ok", at: T0 } }, reset: 0, u: T0 };
    const s = migrate(mixed);
    expect(histView(s, 1)).toEqual({ ok: 0, ko: 1, last: "ko", at: T0 });
    expect(histView(s, 2)).toEqual({ ok: 1, ko: 0, last: "ok", at: T0 });
    expect(sameState(migrate(s), s)).toBe(true);
  });
});

describe("prefs.easy (6.6d, added inside v2)", () => {
  test("missing in an older v2 copy reads as false; a stored value is kept", () => {
    const base = migrate({});
    const old = JSON.parse(JSON.stringify(base));
    delete old.prefs.easy;
    expect(migrate(old).prefs.easy).toBe(false);
    expect(migrate({ ...base, prefs: { ...base.prefs, easy: true, v: 3, d: "x" } }).prefs).toMatchObject({ easy: true, v: 3 });
    expect(migrate({ ...base, prefs: { ...base.prefs, easy: "yes", v: 3, d: "x" } }).prefs.easy).toBe(false);
  });
});

describe("rp, reported quizzes (added inside v2)", () => {
  test("missing in an older v2 copy reads as empty; broken entries are cleaned", () => {
    const old = clone(migrate({})) as Partial<State>;
    delete old.rp;
    expect(migrate(old).rp).toEqual({});
    const r = migrate({ ...migrate({}), rp: { 5: { k: "err", note: 7, at: "x", v: 2, d: "A" }, 6: { k: "boh", v: 1, d: "A" }, 7: "x" } }).rp;
    expect(r["5"]).toEqual({ k: "err", note: "", at: 0, v: 2, d: "A" });
    expect(r["6"].k).toBe("");
    expect(r["7"]).toEqual({ k: "", note: "", at: 0, v: 0, d: "" });
  });
  test("setReport: a newer report wins on every device, removing one is a report with k empty", () => {
    const a = migrate({}), b = migrate({});
    setReport(a, 12, "err", "la giusta è B", "A", T0);
    const ab = mergeState(a, b);
    expect(ab.rp["12"]).toMatchObject({ k: "err", note: "la giusta è B", at: T0, v: 1, d: "A" });
    setReport(ab, 12, "", "", "B", T0 + 1);
    expect(mergeState(a, ab).rp["12"]).toMatchObject({ k: "", v: 2, d: "B" });
    expect(mergeState(ab, a)).toEqual(mergeState(a, ab));
  });
  test("an old copy of the site without rp cannot remove a report when merged", () => {
    const a = migrate({}); setReport(a, 3, "unclear", "", "A", T0);
    const old = clone(a) as Partial<State>; delete old.rp;
    expect(mergeState(a, migrate(old)).rp["3"].k).toBe("unclear");
  });
  test("the note is trimmed and capped at 500 characters", () => {
    const a = migrate({}); setReport(a, 1, "err", "  " + "x".repeat(600) + " ", "A", T0);
    expect(a.rp["1"].note).toBe("x".repeat(500));
  });
});

describe("ex, exercise progress (added inside v2)", () => {
  test("setExercise bumps v", () => {
    const a = migrate({});
    setExercise(a, "3.5", "solo", "A", T0);
    expect(a.ex["3.5"]).toEqual({ r: "solo", at: T0, v: 1, d: "A" });
    setExercise(a, "3.5", "rifare", "A", T0 + 1);
    expect(a.ex["3.5"]).toEqual({ r: "rifare", at: T0 + 1, v: 2, d: "A" });
  });
  test("mergeState ex: newer stamp wins, commutative and idempotent", () => {
    const a = migrate({}), b = migrate({});
    setExercise(a, "3.5", "solo", "A", T0);
    const ab = mergeState(a, b);
    setExercise(ab, "3.5", "aiuto", "B", T0 + 1);
    const m = mergeState(a, ab);
    expect(m.ex["3.5"]).toMatchObject({ r: "aiuto", v: 2, d: "B" });
    expect(mergeState(ab, a)).toEqual(m);
    expect(mergeState(m, m)).toEqual(m);
  });
  test("ex is cleared by reset and stays cleared after merge", () => {
    const old = migrate({});
    setExercise(old, "1.2", "solo", "B", T0);
    const a = clone(old);
    resetProgress(a);
    expect(a.ex).toEqual({});
    setExercise(a, "7.1", "aiuto", "A", T0 + 1);
    for (const m of [mergeState(a, old), mergeState(old, a)]) expect(m.ex).toEqual(a.ex);
  });
  test("migrate: missing ex reads as {}", () => {
    const old = clone(migrate({})) as Partial<State>;
    delete old.ex;
    expect(migrate(old).ex).toEqual({});
  });
  test("migrate: bad r reads as empty", () => {
    const r = migrate({ ...migrate({}), ex: { "3.5": { r: "boh", at: 1, v: 2, d: "A" }, "1.2": "x" } }).ex;
    expect(r["3.5"]).toEqual({ r: "", at: 1, v: 2, d: "A" });
    expect(r["1.2"]).toEqual({ r: "", at: 0, v: 0, d: "" });
  });
});
