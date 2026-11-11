// Quiz with theory (6.6c): phone sheet, PC right column with question grid, never during a simulation.
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

/** Starts a training quiz on the first quizzes that have a scene (so a Course section), plus one more. */
async function startTraining(page, k = 3) {
  await page.evaluate(k => { const qs = __qz.QUIZ.filter(q => q.sc).slice(0, k); __qz.start(qs, { label: "t" }); }, k);
  await expect(page.locator("#quiz")).toBeVisible();
}
const wrongKey = page => page.evaluate(() => { const q = __qz.R.list[__qz.R.i]; return Object.keys(q.o).find(x => x !== q.a); });

test("telefono: Teoria apre il foglio con la sezione del Corso, ✕ ed Esc lo chiudono", async ({ page }, info) => {
  test.skip(info.project.name !== "phone", "phone layout");
  const errors = await openSite(page);
  await startTraining(page);
  await expect(page.locator("#qth")).toBeHidden();
  await expect(page.locator("#qside .qz-grid-box")).toBeHidden();
  await page.locator("#qmeta .thbtn").click();
  await expect(page.locator("#qth")).toBeVisible();
  await expect(page.locator("#qth h3")).not.toBeEmpty();
  await expect(page.locator("#qth .qz-thbody")).not.toBeEmpty();
  await expect(page.locator("#qth [data-co]")).toContainText("a questa sezione");
  await page.locator("#qth [data-thclose]").click();
  await expect(page.locator("#qth")).toBeHidden();
  await page.locator("#qmeta .thbtn").click();
  await page.locator("#qveil").click({ position: { x: 10, y: 10 } });
  await expect(page.locator("#qth")).toBeHidden();
  await page.keyboard.press("t");
  await expect(page.locator("#qth")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.locator("#qth")).toBeHidden();
  // Precedente/Successiva stay on screen at the bottom
  const k = await wrongKey(page);
  await page.locator(`#qchoices .choice[data-k="${k}"]`).click();
  await page.locator("#qafter [data-sol]").click();
  const box = await page.locator("#next").boundingBox(), vh = page.viewportSize().height;
  expect(box.y + box.height).toBeLessThanOrEqual(vh);
  expect(box.height).toBeGreaterThanOrEqual(44);
  expect(errors).toEqual([]);
});

test("Apri il capitolo a questa sezione, poi Torna al quiz (pulsante e Indietro del browser)", async ({ page }) => {
  const errors = await openSite(page);
  await startTraining(page);
  await page.locator(`#qchoices .choice[data-k="${await wrongKey(page)}"]`).click();
  await page.locator("#next").click();
  await expect(page.locator("#qpos")).toHaveText("2 / 3");
  await page.keyboard.press("t"); // phone has no keyboard in real life, but the shortcut works on both
  const go = page.locator("#qth [data-co]");
  const [ch, sec] = await go.evaluate(b => [b.dataset.co, b.dataset.sec]);
  await go.click();
  await expect(page.locator("#corso")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`#corso/${ch}$`));
  await expect(page.locator("#coBack")).toHaveText("← Torna al quiz");
  if (sec) {
    const top = await page.locator(`#co-s${sec}`).evaluate(el => el.getBoundingClientRect().top);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top).toBeLessThan(260);
  }
  await page.locator("#coBack").click();
  await expect(page.locator("#quiz")).toBeVisible();
  await expect(page.locator("#qpos")).toHaveText("2 / 3");
  await expect(page).toHaveURL(/#quiz$/);
  // again, with the browser's Back
  await page.keyboard.press("t");
  await page.locator("#qth [data-co]").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#quiz")).toBeVisible();
  await expect(page.locator("#qpos")).toHaveText("2 / 3");
  // opened from the Course index, the button is the usual one
  await page.evaluate(() => __qz.openCorso("c06"));
  await expect(page.locator("#coBack")).toHaveText("← Indietro");
  expect(errors).toEqual([]);
});

test("PC: griglia delle domande e teoria nella colonna destra, aperta dopo la risposta", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "PC layout");
  const errors = await openSite(page);
  await startTraining(page, 4);
  await expect(page.locator("#qgrid button")).toHaveCount(4);
  await expect(page.locator("#qgridT")).toHaveText("Domande · 1 di 4");
  await expect(page.locator("#qgrid button").nth(1)).toBeDisabled(); // not reached yet
  // before answering: only the reveal button
  await expect(page.locator("#qth .qz-threveal")).toBeVisible();
  await expect(page.locator("#qth .qz-thbody")).toBeHidden();
  await page.locator("#qth .qz-threveal").click();
  await expect(page.locator("#qth .qz-thbody")).toBeVisible();
  await page.keyboard.press("t");
  await expect(page.locator("#qth .qz-thbody")).toBeHidden();
  // answering wrong opens it and colours the grid
  await page.keyboard.press(await wrongKey(page));
  await expect(page.locator("#qth .qz-thbody")).toBeVisible();
  await expect(page.locator("#qgrid button").first()).toHaveClass(/ko/);
  await page.locator("#next").click();
  await expect(page.locator("#qth .qz-thbody")).toBeHidden(); // new question, not answered
  await page.locator("#qgrid button").first().click();
  await expect(page.locator("#qpos")).toHaveText("1 / 4");
  await expect(page.locator("#qgrid button").nth(1)).toBeEnabled(); // reached
  await expect(page.locator("#qgrid button").nth(2)).toBeDisabled();
  // the side column sits to the right of the question
  const q = await page.locator("#qtext").boundingBox(), s = await page.locator("#qside").boundingBox();
  expect(s.x).toBeGreaterThan(q.x + q.width);
  expect(errors).toEqual([]);
});

test("simulazione: niente teoria, griglia libera", async ({ page }, info) => {
  const errors = await openSite(page);
  await page.evaluate(() => __qz.start(__qz.QUIZ.filter(q => q.sc).slice(0, 5), { label: "SIM", sim: 1, seconds: 600 }));
  await expect(page.locator("#qmeta .thbtn")).toHaveCount(0);
  await expect(page.locator("#qth")).toBeHidden();
  await page.keyboard.press("t");
  await expect(page.locator("#qth")).toBeHidden();
  if (info.project.name === "pc") {
    await expect(page.locator("#qkeyT")).toBeHidden();
    await page.locator("#qgrid button").nth(4).click();
    await expect(page.locator("#qpos")).toHaveText("5 / 5");
    await page.keyboard.press("a");
    await expect(page.locator("#qgrid button").nth(4)).toHaveClass(/sel/);
    await expect(page.locator("#qgrid button").nth(4)).not.toHaveClass(/ok|ko/);
  }
  expect(errors).toEqual([]);
});
