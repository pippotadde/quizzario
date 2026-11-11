// Step E1: final check of every screen, phone and PC, light/dark, "Lettura facilitata".
// Measures: horizontal scroll, touch targets >= 44 px, controls without a name,
// text contrast (WCAG AA), visible keyboard focus, no running animations with reduced motion.
// Screenshots go to test-results/e1/ with SHOTS=1 (for visual review).
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz, openMap } = require("./helpers");
const SHOTS = !!process.env.SHOTS, DIR = "test-results/e1";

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

async function check(page, label, info, frame) {
  const target = frame || page;
  // the scene is a fixed full-screen overlay: a full-page shot would show the page behind it
  if (SHOTS) await page.screenshot({ path: `${DIR}/${info.project.name}-${label}.png`, fullPage: !label.includes("scena") });
  const p = await target.evaluate(audit, info.project.name === "phone" ? 44 : 24); // phone: WCAG 2.5.5, PC: 2.5.8
  return p.map(x => `[${label}] ${x}`);
}

const VARIANTS = [["light", false], ["dark", false], ["light", true], ["dark", true]];

for (const [scheme, easy] of VARIANTS) {
  test(`E1 screens ${scheme}${easy ? " easy" : ""}`, async ({ page }, info) => {
    const v = `${scheme}${easy ? "-easy" : ""}`, P = [];
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors = await openSite(page, { colorScheme: scheme });
    if (easy) {
      await page.locator("label:has(#optEasy)").click();
      await expect(page.locator("html")).toHaveAttribute("data-easy", "");
    }
    P.push(...await check(page, `${v}-1-oggi`, info));
    await page.locator("#coOpen").click();
    P.push(...await check(page, `${v}-2-corso`, info));
    await page.locator('[data-co="c06"]').click();
    P.push(...await check(page, `${v}-3-capitolo`, info));
    await toQuiz(page);
    P.push(...await check(page, `${v}-4-quiz-tab`, info));
    await page.locator("#topics button").first().click();
    await page.locator("#quiz").waitFor();
    P.push(...await check(page, `${v}-5-quiz`, info));
    await page.locator("#rpOpen").click();
    await page.locator('[data-rk="err"]').click();
    P.push(...await check(page, `${v}-5b-segnala`, info));
    await page.locator("#qrepNo").click();
    await page.locator("#qchoices button").first().click();
    P.push(...await check(page, `${v}-6-quiz-dopo`, info));
    // finish the session to reach results
    for (let i = 0; i < 80 && !(await page.locator("#results").isVisible()); i++) {
      const k = await page.evaluate(() => { const q = __qz.R.list[__qz.R.i]; return q && q.a; });
      if (k && await page.locator("#qafter").isHidden()) await page.evaluate(k => __qz.answer(k), k);
      if (await page.locator("#next").isVisible()) await page.locator("#next").click(); else break;
    }
    if (await page.locator("#results").isVisible()) P.push(...await check(page, `${v}-7-risultati`, info));
    else P.push(`[${v}] results not reached`);
    await page.evaluate(() => __qz.openScene(Object.keys(__qz.SCENES)[0], 0));
    await expect(page.locator("#scena")).toBeVisible();
    P.push(...await check(page, `${v}-8-scena`, info));
    await page.evaluate(() => __qz.scClose());
    await openMap(page);
    const mf = page.frames().find(f => f !== page.mainFrame());
    P.push(...await check(page, `${v}-9-mappa`, info));
    if (mf) P.push(...await check(page, `${v}-9-mappa-iframe`, info, mf));
    // reduced motion: nothing animating after things settle
    const anim = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).map(a => a.animationName || a.constructor.name));
    if (anim.length) P.push(`[${v}] infinite animations with reduced motion: ${anim.join(",")}`);
    console.log(`\n### ${info.project.name} ${v}: ${P.length} problems\n` + P.join("\n"));
    if (!process.env.E1_REPORT) expect(P).toEqual([]);
    expect(errors).toEqual([]);
  });
}

test("E1 keyboard focus is visible", async ({ page }) => {
  await openSite(page);
  const bad = [];
  for (let i = 0; i < 25; i++) {
    await page.keyboard.press("Tab");
    const r = await page.evaluate(() => {
      const el = document.activeElement; if (!el || el === document.body) return null;
      const cs = getComputedStyle(el);
      const ok = (cs.outlineStyle !== "none" && parseFloat(cs.outlineWidth) > 0) || cs.boxShadow !== "none";
      return ok ? null : el.tagName + "#" + el.id + " " + (el.textContent || "").trim().slice(0, 20);
    });
    if (r) bad.push(r);
  }
  expect(bad).toEqual([]);
});
