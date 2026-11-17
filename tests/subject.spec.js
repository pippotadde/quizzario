// Subject (Task 2.2): with no valid saved choice in localStorage "quizApp.subject" a start screen asks for it;
// once saved it opens directly. Each subject keeps its own progress. The config saves "reti" for every test:
// the tests of the start screen begin with no saved choice.
const { test, expect } = require("@playwright/test");
const { openSite, blockFonts, collectErrors } = require("./helpers");

const NOW = Date.now();
// today's quizReti.v1, as saved before subjects existed
const OLD_RETI = { ver: 1, h: { 7: { ok: 1, ko: 0, last: "ok", at: NOW - 1000 }, 12: { ok: 0, ko: 1, last: "ko", at: NOW - 2000 } }, cs: {}, sessions: [] };

// Open the site with localStorage seeded once (before the first load), with no saved subject unless given.
async function openRaw(page, items, hash = "") {
  await blockFonts(page);
  await page.addInitScript(items => {
    try {
      if (!sessionStorage.getItem("__raw")) {
        localStorage.removeItem("quizApp.subject");
        for (const [k, v] of Object.entries(items)) localStorage.setItem(k, v);
        sessionStorage.setItem("__raw", "1");
      }
    } catch (e) {}
  }, items);
  const errors = collectErrors(page);
  await page.goto("/" + hash);
  return errors;
}

// Pick a subject from the sheet in Oggi; the page reloads.
async function pickSubject(page, name) {
  await page.locator("#subjBtn").click();
  await expect(page.locator("#subjSheet")).toBeVisible();
  await Promise.all([page.waitForEvent("load"), page.locator("#subjSheet").getByRole("button", { name }).click()]);
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#subjBtn")).toContainText(name);
}

test("old Reti progress, no saved subject: start screen, then Reti with progress intact", async ({ page }) => {
  const errors = await openRaw(page, { "quizReti.v1": JSON.stringify(OLD_RETI) }, "#corso/c06");
  const start = page.locator("#subjStart");
  await expect(start).toBeVisible();
  await expect(start.locator("button")).toHaveCount(2);
  await expect(start.getByRole("button", { name: "Reti" })).toBeVisible();
  await expect(start.getByRole("button", { name: "Fisica 2" })).toBeVisible();
  // nothing else started: no store, no route
  expect(await page.evaluate(() => typeof window.__qz)).toBe("undefined");
  expect(await page.evaluate(() => localStorage.getItem("quizApp.subject"))).toBeNull();
  await start.getByRole("button", { name: "Reti" }).click();
  await expect(start).toBeHidden();
  // the link asked for is honoured after the choice
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator("#tabHome").click();
  await expect(page.locator("#subjBtn")).toContainText("Materia · Reti");
  await expect(page).toHaveTitle(/Reti/);
  await expect(page.locator("#mapOpen")).toBeVisible();
  expect(await page.evaluate(() => localStorage.getItem("quizApp.subject"))).toBe("reti");
  expect(await page.evaluate(() => [!!__qz.hist(7), __qz.hist(12).last])).toEqual([true, "ko"]);
  expect(await page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem("quizReti.v1")).h).sort())).toEqual(["12", "7"]);
  expect(await page.evaluate(() => localStorage.getItem("quizFis2.v1"))).toBeNull();
  // the choice stays: next opening goes straight to Reti
  await page.reload();
  await expect(page.locator("#home")).toBeVisible();
  await expect(start).toBeHidden();
  expect(errors).toEqual([]);
});

test("garbage subject: start screen, no crash", async ({ page }) => {
  const errors = await openRaw(page, { "quizApp.subject": "x" });
  await expect(page.locator("#subjStart")).toBeVisible();
  await page.locator("#subjStart").getByRole("button", { name: "Fisica 2" }).click();
  await expect(page.locator("#subjBtn")).toContainText("Materia · Fisica 2");
  expect(await page.evaluate(() => localStorage.getItem("quizApp.subject"))).toBe("fisica2");
  expect(errors).toEqual([]);
});

test("saved subject opens directly", async ({ page }) => {
  const errors = await openRaw(page, { "quizApp.subject": "fisica2" });
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#subjStart")).toBeHidden();
  await expect(page.locator("#subjBtn")).toContainText("Materia · Fisica 2");
  expect(errors).toEqual([]);
});

test("switch to Fisica 2 and back keeps both progresses separate", async ({ page }) => {
  const errors = await openSite(page);
  // Reti: answer one quiz, then back to Oggi
  const n = await page.evaluate(() => { const q = __qz.QUIZ[0]; __qz.start([q], { label: "t" }); __qz.answer(q.a); return q.n; });
  await expect.poll(() => page.evaluate(n => !!(JSON.parse(localStorage.getItem("quizReti.v1") || "{}").h || {})[n], n)).toBe(true);
  await page.goto("/");
  await expect(page.locator("#home")).toBeVisible();

  await pickSubject(page, "Fisica 2");
  await expect(page).toHaveTitle(/Fisica 2/);
  expect(await page.evaluate(() => localStorage.getItem("quizApp.subject"))).toBe("fisica2");
  expect(await page.evaluate(n => !!__qz.hist(n), n)).toBe(false);
  // Fisica 2: a change through a setting (no quizzes yet)
  await page.locator("#optEasy").check();
  await expect.poll(() => page.evaluate(() => (JSON.parse(localStorage.getItem("quizFis2.v1") || "{}").prefs || {}).easy)).toBe(true);

  await pickSubject(page, "Reti");
  expect(await page.evaluate(() => localStorage.getItem("quizApp.subject"))).toBe("reti");
  expect(await page.evaluate(n => !!__qz.hist(n), n)).toBe(true);
  await expect(page.locator("#optEasy")).not.toBeChecked();
  const [reti, fis] = await page.evaluate(() => ["quizReti.v1", "quizFis2.v1"].map(k => JSON.parse(localStorage.getItem(k))));
  expect(reti.h[n]).toBeTruthy();
  expect(!!(reti.prefs && reti.prefs.easy)).toBe(false);
  expect(fis.prefs.easy).toBe(true);
  expect(Object.keys(fis.h || {})).toEqual([]);
  // the device id stays shared between subjects
  expect(await page.evaluate(() => Object.keys(localStorage).filter(k => k.endsWith(".device")))).toEqual(["quizReti.device"]);
  expect(errors).toEqual([]);
});

test("Fisica 2 hides the Mappa tab", async ({ page }) => {
  const errors = await openRaw(page, { "quizApp.subject": "fisica2" });
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#subjBtn")).toContainText("Materia · Fisica 2");
  await expect(page.locator("#mapOpen")).toBeHidden();
  // a #mappa link goes to Oggi
  await page.goto("/#mappa");
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#mappa")).toBeHidden();
  // no quizzes yet: Quiz tab and Corso still open without errors
  await page.locator("#tabQuiz").click();
  await expect(page.locator("#allena")).toBeVisible();
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  await page.locator("#tabHome").click();
  await expect(page.locator("#home")).toBeVisible();
  expect(errors).toEqual([]);
});

test("storage blocked: the choice still opens the subject for this session", async ({ page }) => {
  await blockFonts(page);
  await page.addInitScript(() => {
    Object.defineProperty(window, "localStorage", { get() { throw new Error("blocked"); } });
  });
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator("#subjStart")).toBeVisible();
  await page.locator("#subjStart").getByRole("button", { name: "Fisica 2" }).click();
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#subjBtn")).toContainText("Materia · Fisica 2");
  expect(errors).toEqual([]);
});
