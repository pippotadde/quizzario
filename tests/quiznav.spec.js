// Quiz navigation: Previous / Next buttons, arrow keys, swipe; simulation answers editable until delivery.
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");

const wrongKey = page => page.evaluate(() => { const q = __qz.R.list[__qz.R.i]; return Object.keys(q.o).find(x => x !== q.a); });

test("quiz normale: Precedente rivede la domanda senza poter cambiare risposta", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await expect(page.locator("#prev")).toBeDisabled();
  const k = await wrongKey(page);
  await page.locator(`#qchoices .choice[data-k="${k}"]`).click();
  await page.locator("#next").click();
  await expect(page.locator("#qpos")).toHaveText("2 / 10");
  await expect(page.locator("#next")).toBeHidden(); // must answer or skip first
  await page.locator("#prev").click();
  await expect(page.locator("#qpos")).toHaveText("1 / 10");
  await expect(page.locator(`#qchoices .choice[data-k="${k}"]`)).toHaveClass(/wrong/);
  await expect(page.locator("#qchoices .choice").first()).toBeDisabled();
  await expect(page.locator("#next")).toHaveText("Successiva →");
  await page.locator("#next").click();
  await expect(page.locator("#qpos")).toHaveText("2 / 10");
  expect(await page.evaluate(() => __qz.hist(__qz.R.list[0].n).ko)).toBe(1); // recorded once
  expect(errors).toEqual([]);
});

test("frecce della tastiera nel quiz, ignorate con la scena aperta", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "keyboard");
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await page.keyboard.press("a");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator("#qpos")).toHaveText("2 / 10");
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("#qpos")).toHaveText("1 / 10");
  // B03: with a scene open over the quiz, keys must not reach the quiz
  await page.evaluate(() => __qz.openScene("arq", 0));
  await page.keyboard.press("Enter");
  await page.keyboard.press("b");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Escape");
  await expect(page.locator("#scena")).toBeHidden();
  await expect(page.locator("#qpos")).toHaveText("1 / 10");
  expect(errors).toEqual([]);
});

test("swipe sul telefono", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "touch");
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await page.locator("#qchoices .choice").first().click();
  const swipe = dx => page.evaluate(dx => {
    const el = document.getElementById("quiz"), t = (x) => new Touch({ identifier: 1, target: el, clientX: x, clientY: 300 });
    el.dispatchEvent(new TouchEvent("touchstart", { touches: [t(200)], changedTouches: [t(200)], bubbles: true }));
    el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [t(200 + dx)], bubbles: true }));
  }, dx);
  await swipe(-120);
  await expect(page.locator("#qpos")).toHaveText("2 / 10");
  await swipe(120);
  await expect(page.locator("#qpos")).toHaveText("1 / 10");
  expect(errors).toEqual([]);
});

test("simulazione: si torna indietro e si cambia risposta fino a Consegna", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await page.locator('#qchoices .choice[data-k="A"]').click();
  await page.locator("#next").click();
  await page.locator("#prev").click();
  await expect(page.locator('#qchoices .choice[data-k="A"]')).toHaveClass(/sel/);
  await page.locator('#qchoices .choice[data-k="B"]').click();
  await expect(page.locator('#qchoices .choice[data-k="B"]')).toHaveClass(/sel/);
  const first = await page.evaluate(() => __qz.R.list[0].n);
  for (let i = 0; i < 26; i++) await page.locator("#next").click();
  await expect(page.locator("#next")).toHaveText("Consegna");
  await page.locator("#next").click();
  await expect(page.locator("#results")).toBeVisible();
  expect(await page.evaluate(n => __qz.R.ans[n], first)).toBe("B");
  expect(errors).toEqual([]);
});

test("simulazione: Invio dopo un clic su Successiva avanza di una sola domanda", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "keyboard");
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await page.locator("#next").click();
  await expect(page.locator("#qpos")).toHaveText("2 / 27");
  await page.keyboard.press("Enter");
  await expect(page.locator("#qpos")).toHaveText("3 / 27");
  await page.locator("#prev").click();
  await page.keyboard.press("Enter");
  await expect(page.locator("#qpos")).toHaveText("1 / 27");
  expect(errors).toEqual([]);
});
