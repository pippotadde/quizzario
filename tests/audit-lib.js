// Shared screen audit (step E1, reused by the Fisica 2 final check): horizontal scroll, touch targets,
// controls without a name, text contrast (WCAG AA). Screenshots with SHOTS=1.
const SHOTS = !!process.env.SHOTS;

// Runs inside a document (page or iframe). Returns a list of problems as strings.
function audit(min) {
  const out = [], W = document.documentElement.clientWidth;
  const vis = el => { const r = el.getBoundingClientRect(), cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== "hidden" && cs.display !== "none" && !el.closest("[hidden],[inert]"); };
  const name = el => (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent || el.value || "").trim();
  const tag = el => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + (el.className && typeof el.className === "string" ? "." + el.className.trim().split(/\s+/).join(".") : "") + " «" + name(el).slice(0, 25) + "»";
  if (document.documentElement.scrollWidth > W + 1) out.push("hscroll " + document.documentElement.scrollWidth + ">" + W);
  // touch targets and names
  for (const el of document.querySelectorAll("button, select, summary, input:not([type=file]), [role=button], [role=tab]")) {
    if (!vis(el) || el.closest("svg")) continue; // map nodes: zoomable SVG with a search box
    const hit = el.closest("label") || el, r = hit.getBoundingClientRect();
    if (r.width < min || r.height < min) out.push(`small ${Math.round(r.width)}x${Math.round(r.height)} ${tag(el)}`);
    if (!name(el) && !el.labels?.length) out.push("noname " + tag(el));
  }
  // contrast
  const rgb = s => { const m = s.match(/[\d.]+/g); return m ? m.map(Number) : [0, 0, 0, 0]; };
  const lum = ([r, g, b]) => { const f = c => (c /= 255) <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
  const blend = (fg, bg) => { const a = fg[3] ?? 1; return [0, 1, 2].map(i => fg[i] * a + bg[i] * (1 - a)); };
  const bgOf = el => {
    const stack = [];
    for (let e = el; e; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.backgroundImage !== "none") return null; // gradient/image: skip
      const c = rgb(cs.backgroundColor); if ((c[3] ?? 1) > 0) { stack.push(c); if ((c[3] ?? 1) >= 1) break; }
    }
    let base = [255, 255, 255]; for (const c of stack.reverse()) base = blend(c, base); return base;
  };
  const seen = new Set();
  for (const el of document.querySelectorAll("body *")) {
    if (!vis(el) || el.closest("svg")) continue;
    const own = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim());
    if (!own) continue;
    const cs = getComputedStyle(el), bg = bgOf(el); if (!bg || +cs.opacity < 1) continue;
    const fg = blend(rgb(cs.color), bg), L1 = lum(fg), L2 = lum(bg), ratio = (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    const px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700);
    const need = el.closest("button:disabled,[aria-disabled=true]") ? 0 : large ? 3 : 4.5;
    if (ratio < need) { const k = tag(el) + " " + ratio.toFixed(2); if (!seen.has(k)) { seen.add(k); out.push("contrast " + k); } }
  }
  return out;
}

async function check(page, label, info, frame, DIR = "test-results/e1") {
  const target = frame || page;
  // the scene is a fixed full-screen overlay: a full-page shot would show the page behind it
  if (SHOTS) await page.screenshot({ path: `${DIR}/${info.project.name}-${label}.png`, fullPage: !label.includes("scena") });
  const p = await target.evaluate(audit, info.project.name === "phone" ? 44 : 24); // phone: WCAG 2.5.5, PC: 2.5.8
  return p.map(x => `[${label}] ${x}`);
}

module.exports = { audit, check, SHOTS };
