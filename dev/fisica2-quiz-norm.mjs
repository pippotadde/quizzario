// Text normalization and similarity for Fisica 2 quiz dedupe (used by dev/fisica2-import-more.mjs and the content test).
// norm: lowercase, $…$ formulas stripped, accents folded, punctuation and spaces removed.

/** Normalized text: lowercase, no formulas, no accents, letters and digits only. */
export function norm(s) {
  return String(s ?? "")
    .replace(/\$[^$]*\$/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/** Text with formulas kept but their notation flattened (\\mathrm, \\vec, spacing, braces, _o for _0); punctuation
 * and decimal separators dropped, so 0,6 and 0.6 read the same; signs kept. */
function flat(s) {
  return String(s ?? "")
    .replace(/_\{?o\}?(?![a-z])/g, "_0")
    .replace(/\\times/g, "\\cdot")
    .replace(/\\[ij]math/g, (m) => " " + m[1])
    .replace(/\\varepsilon/g, "\\epsilon")
    .replace(/\\(?:mathrm|text|mathbf|boldsymbol|vec|hat|left|right|d?t?frac|displaystyle|operatorname)\b/g, " ")
    .replace(/\\[,;:! ]/g, " ")
    .replace(/[$°]|\^\{?\\circ\}?/g, " ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u2212/g, "-")
    .replace(/[^a-z0-9+-]/g, "");
}

/** Key of the right option's text, formulas included with their notation flattened. */
export function answerKey(q) {
  return flat(q.o?.[q.a] ?? "");
}

/** Same right answer: equal keys, or long option texts that differ only by a word ending (≥ 40 letters, similarity ≥ 0.95). */
export function sameAnswer(p, q) {
  const a = answerKey(p), b = answerKey(q);
  return a === b || (Math.min(a.length, b.length) >= 40 && similarity(a, b, 0.95) >= 0.95);
}

/** Numbers of the question (text and formulas, not subscripts or unit powers): two versions of a quiz with
 * other data are not duplicates. Digit runs only, so 1,5 and 1.5 or (3,0) and (3, 0) read the same. */
export function numbersOf(s) {
  return (String(s ?? "")
    .replace(/²/g, "^2").replace(/³/g, "^3")
    .replace(/_\{?o\}?(?![a-z])/g, "")
    .replace(/_(\{[^}]*\}|\w)/g, "")
    .replace(/([A-Za-z}\])])\s*\^\s*(\{\s*-?\s*\d+\s*\}|-?\d+)/g, "$1")
    .match(/\d+/g) ?? []).join(" ");
}

/** Normalized question plus options, options sorted so that a different letter order still matches. */
export function quizKey(q) {
  return norm(q.q) + "|" + Object.values(q.o ?? {}).map(norm).sort().join("|");
}

/** Levenshtein similarity in [0, 1]; returns 0 early when it cannot reach `min`. */
export function similarity(a, b, min = 0) {
  if (a === b) return 1;
  const la = a.length, lb = b.length, L = Math.max(la, lb);
  if (!L) return 1;
  if (Math.min(la, lb) / L < min) return 0;
  const maxD = Math.floor((1 - min) * L);
  let prev = Array.from({ length: lb + 1 }, (_, j) => j), cur = new Array(lb + 1);
  for (let i = 1; i <= la; i++) {
    cur[0] = i;
    let rowMin = i;
    for (let j = 1; j <= lb; j++) {
      cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (cur[j] < rowMin) rowMin = cur[j];
    }
    if (min && rowMin > maxD) return 0;
    [prev, cur] = [cur, prev];
  }
  return 1 - prev[lb] / L;
}
