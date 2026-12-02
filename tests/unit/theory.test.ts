// Theory of a quiz (src/core/theory.ts): small fixtures plus the real content.
import { describe, expect, test } from "vitest";
import { contentFor } from "../../src/content";
import { findTheory, sectionBlocks } from "../../src/core/theory";
import type { Chapter, CourseItem } from "../../shared/content-types";
import { IS_SAMPLE } from "./content-mode";

const C = contentFor("reti");

const ch = (id: string, maps: string[], body: Chapter["body"]): Chapter =>
  ({ id, n: 1, part: 1, t: id, sum: "", maps, scenes: [], body } as unknown as Chapter);
const A = ch("a", ["m1"], [["p", "intro"], ["h", "S1"], ["p", "x"], ["scene", "arq", 0, null, ""], ["h", "S2"], ["scene", "arq", 5, null, ""], ["tip", "t"]]);
const B = ch("b", ["m2"], [["h", "T1"], ["scene", "arq", 4, null, ""], ["scene", "ip", 0, null, ""]]);
const COURSE: CourseItem[] = [A, { id: "k", ck: true } as unknown as CourseItem, B];

describe("findTheory", () => {
  test("section above the scene block with the nearest step", () => {
    expect(findTheory({ sc: { id: "arq", step: 6, hl: [], note: "" }, mp: "m1" }, COURSE)).toEqual({ ch: A, k: 4 });
    expect(findTheory({ sc: { id: "arq", step: 1, hl: [], note: "" }, mp: "m1" }, COURSE)).toEqual({ ch: A, k: 1 });
  });
  test("prefers the chapter that lists the quiz's Mappa card", () => {
    expect(findTheory({ sc: { id: "arq", step: 4, hl: [], note: "" }, mp: "m1" }, COURSE)).toEqual({ ch: A, k: 4 });
    expect(findTheory({ sc: { id: "arq", step: 4, hl: [], note: "" }, mp: "m2" }, COURSE)).toEqual({ ch: B, k: 0 });
  });
  test("falls back to the chapter of the Mappa card, then to nothing", () => {
    expect(findTheory({ mp: "m2" }, COURSE)).toEqual({ ch: B, k: null });
    expect(findTheory({ sc: { id: "nope", step: 0, hl: [], note: "" }, mp: "m1" }, COURSE)).toEqual({ ch: A, k: null });
    expect(findTheory({ mp: "zz" }, COURSE)).toBeNull();
  });
  test("findTheory uses sec for a quiz without scene", () => {
    const F = { ...ch("f03", ["f03-gauss", "f03-coulomb"], [["h", "S0"], ["p", "a"], ["h", "S1"], ["p", "b"], ["h", "Gauss"], ["p", "c"]]), sec: { "f03-gauss": 4 } } as Chapter;
    expect(findTheory({ mp: "f03-gauss" }, [F])).toEqual({ ch: F, k: 4 });
    expect(findTheory({ mp: "f03-coulomb" }, [F])).toEqual({ ch: F, k: null });
  });
  test("scene before any heading gives the chapter only", () => {
    const P = ch("p", [], [["scene", "x", 0, null, ""], ["h", "H"]]);
    expect(findTheory({ sc: { id: "x", step: 0, hl: [], note: "" }, mp: "" }, [P])).toEqual({ ch: P, k: null });
  });
});

describe("sectionBlocks", () => {
  test("blocks up to the next heading, scenes left out", () => {
    expect(sectionBlocks(A, 1)).toEqual([["p", "x"]]);
    expect(sectionBlocks(A, 4)).toEqual([["tip", "t"]]);
  });
});

test.skipIf(IS_SAMPLE)("real content: every quiz has a chapter, and most have a section", () => {
  const links = C.sceneLinks;
  let sec = 0;
  for (const q of C.quiz) {
    const sc = links[q.n] || (q.dup !== null ? links[q.dup] : undefined);
    const t = findTheory({ sc, mp: q.mp }, C.course);
    expect(t, `quiz ${q.n}`).not.toBeNull();
    if (t!.k !== null) { sec++; expect(t!.ch.body[t!.k][0]).toBe("h"); }
  }
  expect(sec).toBeGreaterThanOrEqual(290);
});
