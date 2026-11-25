// Numeric answer parsing and checking for the exercises. Pure functions, no DOM.

const SUP: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9", "⁻": "-", "⁺": "+" };

/** Reads a number typed on a phone: «4,5·10^4», «4.5e4», «4,5 × 10⁴», «−3,2·10⁻⁵». null when it is not a number. */
export function parseNum(s: string): number | null {
  let t = s.replace(/\s+/g, "").replace(/[−–]/g, "-");
  t = t.replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, (m) => "^" + [...m].map((c) => SUP[c]).join(""));
  t = t.replace(/(?:×|x|\*|·)10\^?/gi, "e"); // «4,5·10^4» and «4,5·10⁴» (the ^ is already there)
  t = t.replace(/^([-+]?)10\^/, (_m, sg: string) => sg + "1e"); // any other ^ fails the final check
  if ((t.match(/,/g) ?? []).length > 1) return null;
  t = t.replace(",", ".");
  if (!/^[-+]?\d+(\.\d+)?(e[-+]?\d+)?$/i.test(t)) return null;
  const x = Number(t);
  return Number.isFinite(x) ? x : null;
}

export type Check = { kind: "ok" } | { kind: "nan" } | { kind: "ko"; off: number; hint: "" | "pow10" | "sign" };

/** Compares the typed text with the answer, within tol (relative). Diagnoses a wrong power of ten or sign. */
export function checkNum(input: string, ans: number, tol = 0.02): Check {
  const x = parseNum(input);
  if (x === null) return { kind: "nan" };
  if (ans === 0) return Math.abs(x) <= 1e-12 ? { kind: "ok" } : { kind: "ko", off: Infinity, hint: "" };
  const off = Math.abs(x - ans) / Math.abs(ans);
  if (off <= tol) return { kind: "ok" };
  if (Math.abs(-x - ans) / Math.abs(ans) <= tol) return { kind: "ko", off, hint: "sign" };
  if (x !== 0 && x / ans > 0) {
    const k = Math.round(Math.log10(x / ans));
    if (k !== 0 && Math.abs(x / ans / Math.pow(10, k) - 1) <= tol) return { kind: "ko", off, hint: "pow10" };
  }
  return { kind: "ko", off, hint: "" };
}
