// Vite plugin: LaTeX to MathML at build time, for Fisica 2 content only (content/fisica2/** or content-sample/fisica2/**).
// $…$ is inline math, $$…$$ display math, \$ a literal dollar. Strings become text with <math> elements
// (no runtime JS, no fonts: browsers render MathML Core natively); the UI keeps <math> and escapes the rest.
import temml from "temml";
import ts from "typescript";
import { sep } from "node:path";

const DOLLAR = "\u0000D\u0000"; // placeholder for \$ while the formulas are found

/** Replaces $…$ (inline) and $$…$$ (display) with MathML; throws on invalid TeX or an unmatched $. */
export function texToMathml(s) {
  if (!s.includes("$")) return s;
  const src = s.replaceAll("\\$", DOLLAR);
  const out = src.replace(/\$\$([\s\S]+?)\$\$|\$([^$]+?)\$/g, (m, display, inline) => {
    const tex = (display ?? inline).replaceAll(DOLLAR, "\\$");
    try {
      const mathml = temml.renderToString(tex, { displayMode: display !== undefined, throwOnError: true });
      // A display formula wider than the screen scrolls sideways (src/styles/math.css): it must take the focus
      // so that a keyboard user can scroll it (B16, WCAG 2.1.1).
      return display !== undefined ? mathml.replace(/^<math /, '<math tabindex="0" ') : mathml;
    } catch (e) {
      throw new Error(`Invalid TeX in ${JSON.stringify(m.replaceAll(DOLLAR, "\\$"))}: ${e.message}`);
    }
  });
  const stray = out.indexOf("$");
  if (stray >= 0) throw new Error(`Unmatched $ in ${JSON.stringify(s)} at ${JSON.stringify(out.slice(stray, stray + 20))} (write \\$ for a dollar)`);
  return out.replaceAll(DOLLAR, "$");
}

const convertDeep = v => typeof v === "string" ? texToMathml(v)
  : Array.isArray(v) ? v.map(convertDeep)
  : v && typeof v === "object" ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, convertDeep(x)]))
  : v;

// TS: every string literal (and template without substitutions) containing $ is replaced by its converted value.
function convertTs(code, id) {
  const sf = ts.createSourceFile(id, code, ts.ScriptTarget.Latest, true);
  const edits = [];
  const visit = node => {
    if ((ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node)) && node.text.includes("$")) {
      edits.push([node.getStart(sf), node.getEnd(), JSON.stringify(texToMathml(node.text))]);
    }
    // a template with substitutions cannot be converted at build time: a formula there would ship as raw LaTeX
    if ((ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) && node.text.replaceAll("\\$", "").includes("$")) {
      throw new Error(`Formula in a template literal with substitutions, ${id}: ${node.parent.getText(sf)} (use a plain string)`);
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
  let out = code;
  for (const [a, b, s] of edits.reverse()) out = out.slice(0, a) + s + out.slice(b);
  return out;
}

/** Applies texToMathml to the strings of content/fisica2/** and content-sample/fisica2/** (JSON and TS); other files are left alone. */
export default function mathPlugin() {
  const dirs = ["content", "content-sample"].map(d => `${sep}${d}${sep}fisica2${sep}`);
  return {
    name: "fisica2-math",
    enforce: "pre", // before Vite's JSON and TS transforms: the source is still JSON / TS
    transform(code, id) {
      const [file, query = ""] = id.split("?");
      if (/\b(raw|url)\b/.test(query)) return null; // the source as text, not a module
      if (!dirs.some(d => file.replaceAll("/", sep).includes(d)) || !code.includes("$")) return null;
      if (file.endsWith(".json")) return { code: JSON.stringify(convertDeep(JSON.parse(code))), map: null };
      if (file.endsWith(".ts")) return { code: convertTs(code, file), map: null };
      return null;
    },
  };
}
