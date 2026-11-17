// DOM helpers shared by all screens.
/** Element by id; the type parameter names the element kind where it matters (inputs, buttons). */
export const $ = <T extends HTMLElement = HTMLElement>(id: string): T => document.getElementById(id) as T;
const ESC: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
/** Escapes text for HTML (content and attribute values). */
export const esc = (s: unknown): string => String(s).replace(/[&<>"]/g, c => ESC[c]);
/** Escapes text for HTML but keeps the <math> elements made at build time from Fisica 2 LaTeX (dev/vite-math.mjs). */
export const rich = (s: unknown): string => String(s).split(/(<math\b[^>]*>[\s\S]*?<\/math>)/).map((p, i) => i % 2 ? p : esc(p)).join("");
/** Number with at most two decimals and an Italian comma. */
export const fmt = (x: number): string => (Math.round(x * 100) / 100).toString().replace(".", ",");
export function toast(t: string): void { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2200); }
