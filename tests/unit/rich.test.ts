// rich(): quiz and course text is escaped, only MathML made by the build (dev/vite-math.mjs) is kept as markup.
import { describe, expect, test } from "vitest";
import { texToMathml } from "../../dev/vite-math.mjs";
import { esc, rich } from "../../src/ui/dom";
import { contentFor } from "../../src/content";
import { IS_SAMPLE } from "./content-mode";

// what Fisica 2 is expected to use, inline and display
const TEX = [
  "\\frac{\\sigma}{2\\epsilon_0}", "\\vec E\\cdot d\\vec A", "\\oint_S \\vec B\\cdot d\\vec A=0", "\\int_0^\\infty e^{-x}dx",
  "\\sum_{i=1}^n q_i", "\\sqrt[3]{x^2}", "\\sqrt{2}", "\\hat n", "\\nabla\\times\\vec F=-\\frac{\\partial \\vec G}{\\partial s}",
  "\\begin{pmatrix}a&b\\\\c&d\\end{pmatrix}", "\\text{se } x>0 \\text{ e } x<1", "\\mathbf{F}", "\\dfrac{1}{2}",
  "\\left(\\frac{a}{b}\\right)", "\\begin{cases}1&x<0\\\\0&\\text{altrimenti}\\end{cases}", "\\overline{AB}", "\\mathrm{d}",
  "\\,\\quad\\;", "\\boxed{x}", "\\underbrace{a+b}_{n}", "\\begin{aligned}a&=b\\\\c&=d\\end{aligned}", "\\color{red}x",
  "\\approx \\propto \\le \\ge \\ne \\pm \\infty", "\\overrightarrow{AB}", "\\mu_0 I", "\\lambda = \\frac{c}{f}",
];

describe("rich", () => {
  test("keeps the MathML the build makes, inline and display", () => {
    for (const t of TEX) for (const s of ["a $" + t + "$ b", "a $$" + t + "$$ b"]) {
      const m = texToMathml(s);
      expect(rich(m), s).toBe(m);
    }
  });

  test("escapes text around the formulas, and text with no formula", () => {
    expect(rich("a < b & " + texToMathml("$x$"))).toBe("a &lt; b &amp; " + texToMathml("$x$"));
    expect(rich('<b>"x"</b>')).toBe(esc('<b>"x"</b>'));
  });

  test("a display formula keeps its tabindex=0 (B16); any other tabindex is escaped", () => {
    const d = texToMathml("$$x$$");
    expect(d).toContain('tabindex="0"');
    expect(rich(d)).toBe(d);
    const bad = '<math tabindex="5"><mi>x</mi></math>';
    expect(rich(bad)).toBe(esc(bad));
  });

  test.each([
    "<math><mi onclick=alert(1)>x</mi></math>",
    '<math><mi onclick="alert(1)">x</mi></math>',
    '<math href="javascript:alert(1)"><mi>x</mi></math>',
    "<math><img src=x onerror=alert(1)></math>",
    '<math><mi style="background:url(javascript:alert(1))">x</mi></math>',
    '<math><annotation-xml encoding="text/html"><script>alert(1)</script></annotation-xml></math>',
    "<math><mi>x</mi><iframe></iframe></math>",
  ])("escapes untrusted markup: %s", payload => {
    const out = rich("t " + payload);
    expect(out).toBe(esc("t " + payload));
    expect(out).not.toMatch(/<(math|img|mi|iframe|script)\b/);
  });
});

// Reti content has no formulas: every string it can show renders exactly as before (rich = esc)
describe("Reti text renders as before", () => {
  test.skipIf(IS_SAMPLE)("rich equals esc on every Reti string", () => {
    const C = contentFor("reti");
    const strings: string[] = [];
    const walk = (v: unknown): void => { if (typeof v === "string") strings.push(v); else if (v && typeof v === "object") Object.values(v).forEach(walk); };
    walk([C.quiz, C.topics, C.courseParts, C.course]);
    expect(strings.length).toBeGreaterThan(1000);
    for (const t of strings) if (rich(t) !== esc(t)) throw new Error("differs: " + t.slice(0, 80));
  });
});
