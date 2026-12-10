// DOM helpers shared by all screens.
/** Element by id; the type parameter names the element kind where it matters (inputs, buttons). */
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
/** Escapes text for HTML (content and attribute values). */
export const esc = (s: unknown): string => String(s).replace(/[&<>"]/g, c => ESC[c]);
// MathML that rich() keeps: the presentation elements and attributes Temml emits (dev/vite-math.mjs), nothing that
// can hold HTML, links or scripts. Style values are limited to plain declarations (no url(), no escapes); tabindex only as "0" (B16).
const MATH_TAGS = new Set("math mrow mi mn mo mtext ms mspace mfrac msqrt mroot msub msup msubsup munder mover munderover mtable mtr mtd mstyle mpadded mphantom menclose".split(" "));
const MATH_ATTRS = new Set("class display displaystyle scriptlevel mathvariant stretchy fence separator form lspace rspace movablelimits largeop symmetric accent accentunder width height depth notation linethickness columnalign rowalign columnspacing rowspacing columnlines rowlines mathcolor mathbackground mathsize style tabindex".split(" "));
const SAFE_STYLE = /^[a-z0-9\s:;.#%,-]*$/i;
const MATH_TAG = /<\/?([a-z]+)((?:\s+[a-z-]+="[^"<>]*")*)\s*\/?>/gi;
/** True if a <math> segment holds only allowlisted MathML: anything else would be live markup. */
function trustedMath(m: string): boolean {
  let ok = true;
  const rest = m.replace(MATH_TAG, (_t, name: string, attrs: string) => {
    if (!MATH_TAGS.has(name)) ok = false;
    for (const [, a, v] of attrs.matchAll(/([a-z-]+)="([^"]*)"/gi)) if (!MATH_ATTRS.has(a) || (a === "style" && !SAFE_STYLE.test(v)) || (a === "tabindex" && v !== "0")) ok = false;
    return "";
  });
  return ok && !rest.includes("<");
}
/** Escapes text for HTML but keeps the <math> elements made at build time from Fisica 2 LaTeX (dev/vite-math.mjs);
 *  a <math> segment with anything outside the MathML allowlist is escaped whole. */
export const rich = (s: unknown): string => String(s).split(/(<math\b[^>]*>[\s\S]*?<\/math>)/).map((p, i) => i % 2 && trustedMath(p) ? p : esc(p)).join("");
/** Number with at most two decimals and an Italian comma. */
export const fmt = (x: number): string => (Math.round(x * 100) / 100).toString().replace(".", ",");
export function toast(t: string): void { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
