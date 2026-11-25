// Step E1: final check of every screen, phone and PC, light/dark, "Lettura facilitata".
// Measures: horizontal scroll, touch targets >= 44 px, controls without a name,
// text contrast (WCAG AA), visible keyboard focus, no running animations with reduced motion.
// Screenshots go to test-results/e1/ with SHOTS=1 (for visual review).
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz, openMap } = require("./helpers");
const { check } = require("./audit-lib");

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
