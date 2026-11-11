// "Lettura facilitata" (6.6d): a setting saved in prefs, applied as html[data-easy].
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

test("Lettura facilitata: si accende, resta dopo il ricaricamento, si spegne", async ({ page }) => {
  const errors = await openSite(page);
  const html = page.locator("html");
  await expect(html).not.toHaveAttribute("data-easy", /.*/);
  const size = () => page.locator("#home h1 + .sub").evaluate(el => parseFloat(getComputedStyle(document.body).fontSize));
  const before = await size();
  await page.locator("#optEasy").check();
  await expect(html).toHaveAttribute("data-easy", "");
  expect(await size()).toBeGreaterThan(before);
  expect(await page.evaluate(() => __qz.S.prefs.easy)).toBe(true);
  expect(await page.evaluate(() => getComputedStyle(document.body).fontFamily)).toContain("Atkinson Hyperlegible");
  await page.reload();
  await expect(page.locator("#home")).toBeVisible();
  await expect(html).toHaveAttribute("data-easy", "");
  await expect(page.locator("#optEasy")).toBeChecked();
  await page.locator("#optEasy").uncheck();
  await expect(html).not.toHaveAttribute("data-easy", /.*/);
  expect(await page.evaluate(() => __qz.S.prefs.easy)).toBe(false);
  expect(errors).toEqual([]);
});

test("Lettura facilitata sul telefono: capitolo e quiz senza scorrimento orizzontale", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone width");
  const errors = await openSite(page);
  await page.locator("#optEasy").check();
  const wide = () => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  for (const id of await page.evaluate(() => __qz.CO_CHAPTERS.map(c => c.id))) {
    await page.evaluate(id => __qz.openCorso(id), id);
    expect(await wide(), id).toBeLessThanOrEqual(0);
  }
  await page.evaluate(() => __qz.start(__qz.QUIZ.slice(0, 3), { label: "t" }));
  expect(await wide()).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});
