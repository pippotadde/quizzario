// Content consistency, without a browser. Scene steps and rendering are checked by the Playwright suite.
import { describe, expect, test } from "vitest";
import { contentFor } from "../../src/content";
import { SUBJECTS, isSubjectId, type SubjectId } from "../../shared/subjects";
import type { Chapter, Checkpoint, CourseItem, Quiz } from "../../shared/content-types";
import { texToMathml } from "../../dev/vite-math.mjs";
import { sameAnswer } from "../../dev/fisica2-quiz-norm.mjs";
import { EX_LIST } from "@content/fisica2/esercizi";
import { EX_FIGS } from "../../src/ui/figures/ex/index";
import type { Deck } from "../../shared/content-types";
// Fisica 2 quizzes as written (LaTeX), before the build plugin turns formulas into MathML
import FISICA2_QUIZ_RAW from "@content/fisica2/quiz.json?raw";
import { IS_SAMPLE } from "./content-mode";

const isChapter = (c: CourseItem): c is Chapter => "n" in c;
const isCheckpoint = (c: CourseItem): c is Checkpoint => "ck" in c;
/** Topic colours available in src/styles/app.css. */
const LAYERS = ["gen", "l1", "l2", "l3", "l4", "l7"];

describe("subjects", () => {
  test("registry ids match their keys and each subject has content", () => {
    for (const [id, s] of Object.entries(SUBJECTS)) {
      expect(s.id).toBe(id);
      expect(isSubjectId(id)).toBe(true);
      expect(contentFor(s.id).quiz).toBeInstanceOf(Array);
    }
    expect(isSubjectId("chimica")).toBe(false);
    expect(isSubjectId("toString")).toBe(false);
  });

  test("Reti keeps its storage names", () => {
    const r = SUBJECTS.reti;
    expect([r.storageKey, r.remoteDoc, r.exportTag]).toEqual(["quizReti.v1", "quizRetiProgress", "quizReti"]);
  });
});

describe.each(Object.keys(SUBJECTS) as SubjectId[])("%s", (id) => {
  const C = contentFor(id);
  const BY = new Map(C.quiz.map((q) => [q.n, q]));
  const TOPIC_IDS = Object.keys(C.topics);

  describe("quiz", () => {
    test("numbers are unique", () => {
      expect(BY.size).toBe(C.quiz.length);
    });

    test("every quiz is well formed and its topic exists in the subject", () => {
      const bad: string[] = [];
      for (const q of C.quiz) {
        const keys = Object.keys(q.o);
        if (!TOPIC_IDS.includes(q.t)) bad.push(`${q.n} topic ${q.t}`);
        if (!q.q.trim()) bad.push(`${q.n} empty question`);
        if (keys.length < 2 || keys.some((k) => !"ABCDE".includes(k))) bad.push(`${q.n} options ${keys}`);
        if (!keys.includes(q.a)) bad.push(`${q.n} answer ${q.a} not an option`);
        // an unchecked Fisica 2 quiz (v 1 or 2) may have no why-texts yet; once it has some, it needs one per option
        const noWhyYet = id === "fisica2" && q.v !== 0 && !Object.keys(q.x).length;
        if (!noWhyYet && keys.some((k) => !q.x[k as keyof typeof q.x])) bad.push(`${q.n} missing why-text`);
        if (![0, 1, 2].includes(q.v)) bad.push(`${q.n} v ${q.v}`);
        if (SUBJECTS[id].hasMappa && !C.mappaTitles[q.mp]) bad.push(`${q.n} mappa ${q.mp}`);
        if (q.dup !== null && !BY.has(q.dup)) bad.push(`${q.n} dup ${q.dup}`);
        if (q.ng && (q.ng.length !== 2 || q.ng.some((s) => !s))) bad.push(`${q.n} ng`);
      }
      expect(bad).toEqual([]);
    });

    test("explanations have no colons (writing rule)", () => {
      const bad = C.quiz.filter((q) => [q.e, ...Object.values(q.x)].some((t) => /:(\s|$)/.test(t ?? ""))).map((q) => q.n);
      expect(bad).toEqual([]);
    });
  });

  describe("topics", () => {
    test("every topic has a short and a long label", () => {
      expect(TOPIC_IDS.length).toBeGreaterThan(0);
      for (const t of TOPIC_IDS) expect(C.topics[t].every((s) => !!s.trim()), t).toBe(true);
    });

    test("every topic has exactly one known layer colour", () => {
      expect(Object.keys(C.topicLayer).sort()).toEqual([...TOPIC_IDS].sort());
      expect(Object.values(C.topicLayer).filter((l) => !LAYERS.includes(l))).toEqual([]);
    });
  });

  describe("course", () => {
    test("unique ids, known parts", () => {
      expect(new Set(C.course.map((c) => c.id)).size).toBe(C.course.length);
      for (const c of C.course) expect(C.courseParts[c.part], c.id).toBeTruthy();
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
});

describe("reti course", () => {
  const C = contentFor("reti");
  const chapters = C.course.filter(isChapter);

  test.skipIf(IS_SAMPLE)("19 chapters numbered 1–19 in order", () => {
    expect(chapters.map((c) => c.n)).toEqual(Array.from({ length: 19 }, (_, i) => i + 1));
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
});

describe("fisica2", () => {
  const C = contentFor("fisica2");
  const RAW: Quiz[] = JSON.parse(FISICA2_QUIZ_RAW);

  test.skipIf(IS_SAMPLE)("course chapters so far, topics F1–F9", () => {
    expect(C.course.map((c) => c.id)).toEqual(["f01", "f02", "kF02", "f03", "kF03", "f04", "kF04", "f05", "kF05", "f06", "kF06"]);
    expect(Object.keys(C.topics)).toEqual(["F1", "F2", "F3", "F4", "F5", "F6", "F7", "F8", "F9"]);
  });

  const MOODLE = C.quiz.filter((q) => q.src === "moodle");
  const RAW_BY = new Map(RAW.map((q) => [q.n, q]));
  /** Number range of each collection (n = base + original number). */
  const RANGE: Record<string, [number, number]> = {
    moodle: [1, 999], qe: [1000, 1999], qr: [2000, 2999], q21: [3000, 3999],
    sim: [4000, 4999], db: [5000, 5999], rem: [6000, 6999], dom: [7000, 7999],
  };

  test.skipIf(IS_SAMPLE)("155 Moodle quizzes numbered 1–155, with four options", () => {
    expect(MOODLE.map((q) => q.n)).toEqual(Array.from({ length: 155 }, (_, i) => i + 1));
    expect(MOODLE.filter((q) => Object.keys(q.o).join("") !== "ABCD").map((q) => q.n)).toEqual([]);
  });

  test("every Moodle quiz has been checked (v 0 or 1)", () => {
    expect(MOODLE.filter((q) => q.v === 2).map((q) => q.n)).toEqual([]);
  });

  const F01 = C.course.find((c) => c.id === "f01") as Chapter;
  const F02 = C.course.find((c) => c.id === "f02") as Chapter;
  const BASICS = C.quiz.filter((q) => q.t === "F1" || q.t === "F2");

  test("every non-dup F1/F2 quiz has been checked (v 0 or 1)", () => {
    expect(BASICS.filter((q) => q.dup === null && q.v === 2).map((q) => q.n)).toEqual([]);
  });

  test("every verified F1/F2 quiz has a section tag of its chapter", () => {
    const bad = BASICS.filter((q) => q.v !== 2 && !((q.t === "F1" ? F01 : F02).maps ?? []).includes(q.mp ?? "")).map(
      (q) => `${q.n} ${q.mp}`,
    );
    expect(bad).toEqual([]);
  });

  const F03 = C.course.find((c) => c.id === "f03") as Chapter;
  const ELECTRO = C.quiz.filter((q) => q.t === "F3" || q.t === "F4");

  test("every non-dup F3/F4 quiz has been checked (v 0 or 1)", () => {
    expect(ELECTRO.filter((q) => q.dup === null && q.v === 2).map((q) => q.n)).toEqual([]);
  });

  test("every verified F3/F4 quiz has a section tag of f03", () => {
    const bad = ELECTRO.filter((q) => q.v !== 2 && !(F03.maps ?? []).includes(q.mp ?? "")).map((q) => `${q.n} ${q.mp}`);
    expect(bad).toEqual([]);
  });

  const F04 = C.course.find((c) => c.id === "f04") as Chapter;
  const MAGNETO = C.quiz.filter((q) => q.t === "F5" || q.t === "F6");

  test("every non-dup F5/F6 quiz has been checked (v 0 or 1)", () => {
    expect(MAGNETO.filter((q) => q.dup === null && q.v === 2).map((q) => q.n)).toEqual([]);
  });

  test("every verified F5/F6 quiz has a section tag of f04", () => {
    const bad = MAGNETO.filter((q) => q.v !== 2 && !(F04.maps ?? []).includes(q.mp ?? "")).map((q) => `${q.n} ${q.mp}`);
    expect(bad).toEqual([]);
  });

  const F05 = C.course.find((c) => c.id === "f05") as Chapter;
  const DYNAMO = C.quiz.filter((q) => q.t === "F7" || q.t === "F8");

  test("every non-dup F7/F8 quiz has been checked (v 0 or 1)", () => {
    expect(DYNAMO.filter((q) => q.dup === null && q.v === 2).map((q) => q.n)).toEqual([]);
  });

  test("every verified F7/F8 quiz has a section tag of f05", () => {
    const bad = DYNAMO.filter((q) => q.v !== 2 && !(F05.maps ?? []).includes(q.mp ?? "")).map((q) => `${q.n} ${q.mp}`);
    expect(bad).toEqual([]);
  });

  const F06 = C.course.find((c) => c.id === "f06") as Chapter;
  const WAVES = C.quiz.filter((q) => q.t === "F9");

  test("every non-dup F9 quiz has been checked (v 0 or 1)", () => {
    expect(WAVES.filter((q) => q.dup === null && q.v === 2).map((q) => q.n)).toEqual([]);
  });

  test("every verified F9 quiz has a section tag of f06", () => {
    const bad = WAVES.filter((q) => q.v !== 2 && !(F06.maps ?? []).includes(q.mp ?? "")).map((q) => `${q.n} ${q.mp}`);
    expect(bad).toEqual([]);
  });

  // Intensity is the time average: a boxed formula of the Poynting section has the factor 1/2.
  // The imported chapter holds MathML (build plugin), so the expected pieces are rendered the same way.
  test.skipIf(IS_SAMPLE)("f06 intensity text has the factor one half", () => {
    const F06 = C.course.find((c) => c.id === "f06") as Chapter;
    const i = F06.sec!["f06-poynting"];
    expect(F06.body[i][0]).toBe("h");
    let j = i + 1;
    while (j < F06.body.length && F06.body[j][0] !== "h") j++;
    const formulas = F06.body.slice(i, j).filter((b) => b[0] === "f").map((b) => b[1] as string);
    const inner = (tex: string) => texToMathml(`$${tex}$`).replace(/^<math[^>]*><mrow>/, "").replace(/<\/mrow><\/math>$/, "");
    const box = /style="[^"]*border[^"]*"/.exec(texToMathml("$\\boxed{x}$"))![0];
    const half = ["\\frac12\\epsilon_0cE_0^2", "\\frac{1}{2}\\epsilon_0 c E_0^2"].map(inner);
    const boxed = formulas.filter((f) => f.includes(box));
    expect(boxed.length).toBeGreaterThanOrEqual(1);
    expect(boxed.some((f) => half.some((h) => f.includes(h)))).toBe(true);
  });

  // Slide 2 pp. 13–20: the worked examples keep their results (hand-checked). The imported chapter holds MathML.
  test.skipIf(IS_SAMPLE)("f02 slide examples are written with their results", () => {
    const F02 = C.course.find((c) => c.id === "f02") as Chapter | undefined;
    expect(F02).toBeTruthy();
    const strings = (v: unknown): string[] => (typeof v === "string" ? [v] : Array.isArray(v) ? v.flatMap(strings) : []);
    const section = (tag: string) => {
      const i = F02!.sec![tag];
      expect(F02!.body[i][0]).toBe("h");
      let j = i + 1;
      while (j < F02!.body.length && F02!.body[j][0] !== "h") j++;
      return strings(F02!.body.slice(i, j)).join("\n");
    };
    const inner = (tex: string) => texToMathml(`$${tex}$`).replace(/^<math[^>]*><mrow>/, "").replace(/<\/mrow><\/math>$/, "");
    const missing = (tag: string, texs: string[]) => { const s = section(tag); return texs.filter((t) => !s.includes(inner(t))); };
    // Results the public repo can't quote (the leak checker finds them in the private content): how many times
    // the left side is followed by «=» in the section.
    const results = (tag: string, lhs: string) => section(tag).split(inner(lhs) + "<mo>=</mo>").length - 1;
    // example 1 (div 7, curl 0, laplacian 0) and example 2
    expect(missing("f02-nabla", [
      "\\nabla\\cdot\\mathbf h=7", "\\nabla\\times\\mathbf h=(0,\\ 0,\\ 0)", "\\nabla^2\\mathbf h=(0,\\ 0,\\ 0)",
      "\\nabla\\cdot\\mathbf h=6x+4",
      "\\nabla^2\\mathbf h=(6,\\ 0,\\ 2)",
    ])).toEqual([]);
    expect(results("f02-nabla", "\\nabla\\times\\mathbf h")).toBeGreaterThanOrEqual(2);
    // the four fields of the paddle wheel, with the circulation around the axis
    expect(missing("f02-macro-micro", [
      "\\nabla\\times\\mathbf C=(0,\\ 0,\\ 2)",
      "\\nabla\\times\\mathbf C=\\mathbf 0", "\\nabla\\times\\mathbf C=(0,\\ 0,\\ -1)",
    ])).toEqual([]);
    expect(results("f02-macro-micro", "\\nabla\\times\\mathbf C")).toBeGreaterThanOrEqual(4);
    expect(results("f02-macro-micro", "\\oint\\mathbf C\\cdot d\\mathbf s")).toBeGreaterThanOrEqual(1);
  });

  test("a checked quiz has an explanation that names its source", () => {
    // v 0, Moodle v 1, or any quiz that already has an explanation; imported v 1 quizzes wait for Task 7
    const bad = C.quiz.filter((q) => (q.v === 0 || q.src === "moodle" || q.e) && !/Fonte /.test(q.e)).map((q) => q.n);
    expect(bad).toEqual([]);
  });

  test.skipIf(IS_SAMPLE)("every collection is imported and n ranges match src", () => {
    expect([...new Set(C.quiz.map((q) => q.src))]).toEqual(Object.keys(RANGE));
    const bad = C.quiz.filter((q) => !RANGE[q.src ?? ""] || q.n < RANGE[q.src!][0] || q.n > RANGE[q.src!][1]).map((q) => `${q.n} ${q.src}`);
    expect(bad).toEqual([]);
  });

  test("dup pairs have the same right option text", () => {
    // texts as written (LaTeX); a different right answer is allowed only when the later quiz is flagged (v 1, row in BUGS.md)
    const bad: string[] = [];
    for (const q of RAW.filter((q) => q.dup !== null)) {
      const first = RAW_BY.get(q.dup!);
      if (!first || first.n >= q.n || first.dup !== null) bad.push(`${q.n} dup ${q.dup} not an earlier original`);
      else if (!sameAnswer(q, first) && q.v !== 1) bad.push(`${q.n} vs ${first.n}`);
    }
    expect(bad).toEqual([]);
  });

  test("no quiz text mentions «figura» without a description", () => {
    // the question text; an option may still say «il piano della figura» (sim 6) without needing a picture
    const bad = RAW.filter((q) => /\bfigur[ae]\b/i.test(q.q) && !/\[Figura[^\]]+\]/.test(q.q)).map((q) => q.n);
    expect(bad).toEqual([]);
  });

  test("every formula in questions and options converts to MathML", () => {
    expect(RAW.length).toBe(C.quiz.length);
    const bad: string[] = [];
    for (const q of RAW) {
      for (const s of [q.q, ...Object.values(q.o), q.e, ...Object.values(q.x)]) {
        try { texToMathml(s ?? ""); } catch (e) { bad.push(`${q.n} ${(e as Error).message}`); }
      }
    }
    expect(bad).toEqual([]);
  });
});

describe("fisica2 exercises", () => {
  const C = contentFor("fisica2");
  const EXS = C.exercises ?? [];
  const CHAPS = new Map(C.course.filter(isChapter).map((c) => [c.id, c]));

  test.skipIf(IS_SAMPLE)("exercises: ids unique, deck lists match EX_LIST, chapters, sections, sources, parts, steps", () => {
    const bad: string[] = [];
    expect(new Set(EXS.map((e) => e.id)).size).toBe(EXS.length);
    for (const d of Object.keys(EX_LIST) as Deck[]) {
      for (const e of EXS.filter((e) => e.deck === d)) if (!EX_LIST[d].includes(e.id)) bad.push(`${e.id} not in EX_LIST ${d}`);
    }
    for (const e of EXS) {
      const ch = CHAPS.get(e.ch);
      if (!["f03", "f04", "f05", "f06"].includes(e.ch) || !ch) bad.push(`${e.id} ch ${e.ch}`);
      else if (e.sec !== undefined && !(e.sec in (ch.sec ?? {}))) bad.push(`${e.id} sec ${e.sec}`);
      if (!/^Fonte slide [3-6]\.2 p\. \d+, MNV prob\. \d+\.\d+/.test(e.src)) bad.push(`${e.id} src`);
      if (e.parts.length < 1) bad.push(`${e.id} no parts`);
      if (e.steps.length < 1) bad.push(`${e.id} no steps`);
      if (e.steps.some((s) => s.why.length < 1)) bad.push(`${e.id} step without why`);
      if (new Set(e.parts.map((p) => p.k)).size !== e.parts.length) bad.push(`${e.id} duplicate k`);
      for (const p of e.parts) {
        if (p.ans !== null && !Number.isFinite(p.ans)) bad.push(`${e.id}${p.k} ans`);
        if (p.ans !== null && p.unit.length === 0) bad.push(`${e.id}${p.k} unit`);
      }
      if (e.fig !== undefined && !(e.fig in EX_FIGS)) bad.push(`${e.id} fig ${e.fig}`);
    }
    expect(bad).toEqual([]);
  });

  test("deck 3.2 complete", () => {
    expect(EXS.filter((e) => e.deck === "3.2").map((e) => e.id).sort()).toEqual([...EX_LIST["3.2"]].sort());
  });

  test("deck 4.2 complete", () => {
    expect(EXS.filter((e) => e.deck === "4.2").map((e) => e.id).sort()).toEqual([...EX_LIST["4.2"]].sort());
  });

  test("deck 6.2 complete", () => {
    expect(EXS.filter((e) => e.deck === "6.2").map((e) => e.id).sort()).toEqual([...EX_LIST["6.2"]].sort());
  });

  test("deck 5.2 complete", () => {
    expect(EXS.filter((e) => e.deck === "5.2").map((e) => e.id).sort()).toEqual([...EX_LIST["5.2"]].sort());
  });

  test.skipIf(IS_SAMPLE)("48 exercises in total, every one of EX_LIST", () => {
    expect(EXS).toHaveLength(48);
    expect(Object.values(EX_LIST).flat()).toHaveLength(48);
    expect(EXS.map((e) => e.id).sort()).toEqual(Object.values(EX_LIST).flat().sort());
  });

  test.skipIf(IS_SAMPLE)("exercise figures: SVG, plain-text caption with no «|», every figure used", () => {
    const used = new Set(EXS.map((e) => e.fig));
    for (const [k, f] of Object.entries(EX_FIGS)) {
      expect(f.svg().trimStart().startsWith("<svg"), k).toBe(true);
      expect(f.svg(), k).not.toMatch(/\$|\\[a-z]/);
      expect(f.cap.includes("|") || f.cap.includes("$"), k).toBe(false);
      expect(used.has(k), k).toBe(true);
    }
  });

  test("exercises convert to MathML", () => {
    const bad: string[] = [];
    for (const e of EXS) {
      const strs = [e.t, e.q, e.hint, ...e.parts.flatMap((p) => [p.q, p.unit, p.show]),
        ...e.steps.flatMap((s) => [s.t, ...s.why, ...s.body.flatMap((b) => b.flat(2).filter((x): x is string => typeof x === "string"))])];
      for (const s of strs) {
        try { texToMathml(s); } catch (x) { bad.push(`${e.id} ${(x as Error).message}`); }
      }
    }
    expect(bad).toEqual([]);
  });
});
