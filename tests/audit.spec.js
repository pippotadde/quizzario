// Regression tests for the high-priority problems found in AUDIT.md (phase 6.4).
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");

test("Audit: in home «Allenati» viene prima delle Scene animate", async ({ page }) => {
  const errors = await openSite(page);
  const order = await page.evaluate(() => [...document.querySelectorAll("#allena h2")].map(h => h.textContent));
  expect(order.indexOf("Allenati")).toBeLessThan(order.indexOf("Scene animate"));
  expect(order.indexOf("Simulazione d'esame")).toBeLessThan(order.indexOf("Scene animate"));
  expect(errors).toEqual([]);
});

test("Audit: «Interrotto dopo 1 domanda» al singolare", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await page.locator("#qchoices .choice").first().click();
  await page.locator("#quit").click();
  await expect(page.locator("#rsub")).toContainText("Interrotto dopo 1 domanda su 10");
  expect(errors).toEqual([]);
});

test("Audit: nel Corso «← Indietro» è staccato dal titolo", async ({ page }) => {
  const errors = await openSite(page);
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  const gap = await page.evaluate(() => {
    const b = document.getElementById("coBack").getBoundingClientRect();
    const t = document.getElementById("coBar").getBoundingClientRect();
    return t.left - b.right;
  });
  expect(gap).toBeGreaterThanOrEqual(8);
  expect(errors).toEqual([]);
});
