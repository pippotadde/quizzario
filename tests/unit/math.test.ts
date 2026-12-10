// Build-time LaTeX to MathML (dev/vite-math.mjs): $…$ and $$…$$ in Fisica 2 content become MathML.
import { describe, expect, test } from "vitest";
import mathPlugin, { texToMathml } from "../../dev/vite-math.mjs";
import { IS_SAMPLE } from "./content-mode";

// every Fisica 2 content file, as source text (the ?raw query skips the plugin), keyed by path from the project root
const SOURCES = import.meta.glob<string>("@content/fisica2/**/*.{json,ts}", { query: "?raw", import: "default", eager: true });
const FISICA2 = "/root-of-test/content/fisica2";

describe("texToMathml", () => {
  test("inline formula becomes MathML", () => {
    const out = texToMathml("$\\frac{\\sigma}{2\\epsilon_0}$");
    expect(out).toContain("<math");
    expect(out).toContain("<mfrac>");
    expect(out).not.toContain("$");
  });

  test("display formula becomes block MathML", () => {
    const out = texToMathml("Campo: $$E = \\frac{q}{4\\pi\\epsilon_0 r^2}$$ fine");
    expect(out.startsWith("Campo: <math")).toBe(true);
    expect(out).toContain('display="block"');
    expect(out).toContain('<math tabindex="0" '); // B16: a scrolling box must take the focus
    expect(texToMathml("$x$")).not.toContain("tabindex"); // inline formulas are not focus stops
    expect(out.endsWith("</math> fine")).toBe(true);
  });

  test("text without $ is unchanged", () => {
    const s = "Un condensatore piano con a < b & \"virgolette\"";
    expect(texToMathml(s)).toBe(s);
  });

  test("\\$ stays a literal dollar", () => {
    expect(texToMathml("costa 5\\$ e $x$")).toMatch(/^costa 5\$ e <math[\s\S]*<\/math>$/);
  });

  test("invalid TeX throws with the source snippet", () => {
    expect(() => texToMathml("$\\frac{a$")).toThrow("\\frac{a");
  });

  test("an unmatched $ throws", () => {
    expect(() => texToMathml("prezzo $5")).toThrow("$5");
  });
});

describe("mathPlugin", () => {
  const plugin = mathPlugin() as unknown as { transform(code: string, id: string): { code: string } | null };

  test("converts strings of Fisica 2 JSON and TS, leaves Reti alone", () => {
    const json = plugin.transform(JSON.stringify([{ q: "$x^2$", o: { A: "no" } }]), FISICA2 + "/quiz.json");
    expect(JSON.parse(json!.code)[0].q).toContain("<msup>");
    const ts = plugin.transform('export const A = "Flusso $\\\\Phi$"; // l\'idea', FISICA2 + "/course/x.ts");
    expect(ts!.code).toContain("<math");
    expect(ts!.code).toContain("// l'idea");
    expect(plugin.transform('export const A = "$x$";', "/root-of-test/content/reti/topics.ts")).toBeNull();
    expect(plugin.transform('export default "$x$";', FISICA2 + "/topics.ts?raw")).toBeNull();
    expect(plugin.transform('export const A = "$x$";', "/root-of-test/content-sample/fisica2/x.ts")!.code).toContain("<math");
  });

  test("every string in content/fisica2/** converts", () => {
    const all = Object.entries(SOURCES);
    expect(all.map(([f]) => f)).toContain(IS_SAMPLE ? "/content-sample/fisica2/quiz.json" : "/content/fisica2/quiz.json");
    for (const [f, code] of all) expect(() => plugin.transform(code, f), f).not.toThrow();
  }, 30000);

  test("a template with substitutions and a formula is a build error with the snippet", () => {
    const code = "const x = 1; export const A = `Flusso $\\\\Phi$ di ${x}`;";
    expect(() => plugin.transform(code, FISICA2 + "/course/x.ts")).toThrow("Flusso $\\\\Phi$"); // the snippet as written in the source
    expect(() => plugin.transform("const x = 1; export const A = `${x} vale $E$`;", FISICA2 + "/course/x.ts")).toThrow("vale $E$");
  });

  test("a template with substitutions and no formula is left as it is", () => {
    const code = "const x = 1; export const A = `costa ${x} euro, 5\\\\$`;";
    expect(plugin.transform(code, FISICA2 + "/course/x.ts")?.code ?? code).toBe(code);
  });
});
