// Smoke suite on the sample content: the app boots, a chapter opens, a quiz answer persists, formulas render,
// an exercise is checked. No text of the real content is asserted: texts and ids come from the in-page data.
const { test, expect } = require("@playwright/test");
const { openSite, blockFonts, collectErrors } = require("../helpers");

async function openFis2(page) {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  return errors;
}

test("start screen picks Reti then shows home", async ({ page }) => {
  await blockFonts(page);
  await page.addInitScript(() => { try { if (!sessionStorage.getItem("__raw")) { localStorage.removeItem("quizApp.subject"); sessionStorage.setItem("__raw", "1"); } } catch (e) {} });
  const errors = collectErrors(page);
  await page.goto("/");
  const start = page.locator("#subjStart");
  await expect(start).toBeVisible();
  await start.getByRole("button", { name: "Reti" }).click();
  await expect(start).toBeHidden();
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#subjBtn")).toContainText("Reti");
  expect(await page.evaluate(() => localStorage.getItem("quizApp.subject"))).toBe("reti");
  expect(errors).toEqual([]);
});

test("Reti chapter 1 opens and marks read", async ({ page }) => {
  const errors = await openSite(page);
  const title = await page.evaluate(() => __qz.CO_BY.c01.t);
  await page.evaluate(() => __qz.openCorso("c01"));
  await expect(page.locator("#corso")).toBeVisible();
  await expect(page.locator("#coBody h1")).toHaveText(title);
  await page.locator("#coDone").click();
  await expect(page.locator("#coDone")).toHaveText("✓ Capitolo letto");
  await expect.poll(() => page.evaluate(() => !!JSON.parse(localStorage.getItem("quizReti.v1") || "{}").cs?.c01)).toBe(true);
  expect(errors).toEqual([]);
});

test("quiz answer is saved and survives reload", async ({ page }) => {
  const errors = await openSite(page);
  const n = await page.evaluate(() => { const q = __qz.QUIZ[0]; __qz.start([q], { label: "smoke" }); __qz.answer(q.a); return q.n; });
  await expect.poll(() => page.evaluate(n => !!(JSON.parse(localStorage.getItem("quizReti.v1") || "{}").h || {})[n], n)).toBe(true);
  await page.reload();
  await expect(page.locator("#home")).toBeVisible();
  expect(await page.evaluate(n => !!__qz.hist(n), n)).toBe(true);
  expect(errors).toEqual([]);
});

test("Fisica 2 chapter renders MathML", async ({ page }) => {
  const errors = await openFis2(page);
  await page.evaluate(() => __qz.openCorso("f01"));
  await expect(page.locator("#corso")).toBeVisible();
  await expect(page.locator("#coBody h1")).toBeVisible();
  await expect(page.locator("#coBody math").first()).toBeAttached();
  expect(await page.locator("#coBody").innerText()).not.toContain("$");
  expect(errors).toEqual([]);
});

test("exercise opens and checks a result", async ({ page }) => {
  const errors = await openFis2(page);
  // the first part of the first exercise, read from the in-page data
  const ex = await page.evaluate(() => { const e = __qz.EXERCISES[0]; return { id: e.id, t: e.t, k: e.parts[0].k, ans: e.parts[0].ans }; });
  await page.evaluate(id => __qz.openEsercizi(id), ex.id);
  await expect(page.locator("#esercizi")).toBeVisible();
  await expect(page.locator("#exBody h1")).toContainText("Problema " + ex.id);
  const part = page.locator(`#exBody .ex-part[data-k="${ex.k}"]`);
  await part.locator("input").fill(String(ex.ans));
  await part.locator("button", { hasText: "Controlla" }).click();
  await expect(part.locator(".ex-fb")).toContainText("Giusto");
  expect(errors).toEqual([]);
});
