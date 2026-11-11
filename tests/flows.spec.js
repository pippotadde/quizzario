// User flows: random quiz, challenge, review mistakes, simulation with timer, saved, filters, save/reload, sync.
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");

async function answerAll(page, pick = "wrong") {
  for (let i = 0; i < 40; i++) {
    if (await page.locator("#results").isVisible()) return;
    const k = await page.evaluate(pick => { const q = __qz.R.list[__qz.R.i]; return pick === "right" ? q.a : Object.keys(q.o).find(x => x !== q.a); }, pick);
    await page.locator(`#qchoices .choice[data-k="${k}"]`).click();
    await page.locator("#next").click();
  }
}

test("quiz a caso fino ai risultati, poi ripassa errori", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await expect(page.locator("#qpos")).toHaveText("1 / 10");
  await answerAll(page, "wrong");
  await expect(page.locator("#results")).toBeVisible();
  await expect(page.locator("#rscore")).toContainText("Sbagliate");
  await page.locator("#home2").click();
  await toQuiz(page);
  await expect(page.locator('#modes [data-m="wrong"] .count')).toHaveText("10 disponibili");
  await toQuiz(page);
  await page.locator('#modes [data-m="wrong"]').click();
  await answerAll(page, "right");
  await page.locator("#home2").click();
  await toQuiz(page);
  await expect(page.locator('#modes [data-m="wrong"]')).toBeDisabled();
  // challenge mode is always enabled
  await toQuiz(page);
  await page.locator('#modes [data-m="hard"]').click();
  await expect(page.locator("#quiz")).toBeVisible();
  expect(errors).toEqual([]);
});

test("simulazione con timer fino ai risultati", async ({ page }) => {
  await page.clock.install();
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await expect(page.locator("#qpos")).toHaveText("1 / 27");
  await expect(page.locator("#qright .timer")).toContainText("50:00");
  await page.locator("#qchoices .choice").first().click();
  await expect(page.locator("#qafter")).toBeEmpty(); // no solution during the simulation
  await page.clock.runFor(50 * 60 * 1000 + 2000);
  await expect(page.locator("#results")).toBeVisible();
  await expect(page.locator("#rtitle")).toHaveText("Simulazione SIM1");
  expect(await page.evaluate(() => __qz.S.sessions.slice(-1)[0].sim)).toBe(1);
  expect(errors).toEqual([]);
});

test("salvati e filtri", async ({ page }) => {
  const errors = await openSite(page);
  const total = async () => +(await page.locator("#stats .stat b").first().textContent()).split("/")[1];
  const both = await total();
  await page.locator("#optVer").uncheck();
  const noVer = await total();
  await page.locator("#optSim").uncheck();
  const all = await total();
  expect(noVer).toBeGreaterThan(both);
  expect(all).toBeGreaterThan(noVer);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await page.locator("#star").click();
  await expect(page.locator("#star")).toHaveText("★ Salvato");
  await page.locator("#quit").click();
  await toQuiz(page);
  await expect(page.locator('#modes [data-m="saved"] .count')).toHaveText("1 disponibili");
  expect(errors).toEqual([]);
});

test("salvataggio e ricarica dei progressi con lo stub", async ({ page, context }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await page.locator("#qchoices .choice").first().click();
  await page.waitForTimeout(1200); // debounce of the remote push
  const n = await page.evaluate(() => Object.keys(__qz.S.h).length);
  expect(n).toBe(1);
  // the "other device": same stub db, empty local storage
  await page.evaluate(() => localStorage.removeItem("quizReti.v1"));
  await page.reload();
  await page.waitForFunction(() => Object.keys(__qz.S.h).length === 1);
  // a second tab sees changes live
  const p2 = await context.newPage();
  await p2.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
  await p2.goto("/");
  await p2.waitForFunction(() => Object.keys(__qz.S.h).length === 1);
  await page.evaluate(() => { __qz.S.sv = { 5: { on: true, at: Date.now() } }; __qz.save(); });
  await p2.waitForFunction(() => __qz.S.sv && __qz.S.sv[5] && __qz.S.sv[5].on, null, { timeout: 5000 });
  expect(errors).toEqual([]);
});
