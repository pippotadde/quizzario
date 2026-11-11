// Phase 6.2 / B01: browser Back, direct links, arrows and swipe in scenes.
const { test, expect } = require("@playwright/test");
const { openSite, openMap, toQuiz } = require("./helpers");

const hash = page => page.evaluate(() => location.hash);

test("B01: Indietro da un quiz senza risposte torna all'inizio e non esce dal sito", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await expect(page.locator("#quiz")).toBeVisible();
  await expect.poll(() => hash(page)).toBe("#quiz");
  await page.goBack();
  await expect(page.locator("#allena")).toBeVisible(); // back to the Quiz tab it was started from
  await expect.poll(() => hash(page)).toBe("#allenati");
  expect(errors).toEqual([]);
});

test("B01: Indietro da un quiz con risposte mostra i risultati, poi torna all'inizio", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await page.locator("#qchoices .choice").first().click();
  await page.goBack();
  await expect(page.locator("#results")).toBeVisible();
  await expect.poll(() => hash(page)).toBe("#risultati");
  expect(await page.evaluate(() => __qz.sessions().length)).toBe(1);
  await page.goBack();
  await expect(page.locator("#allena")).toBeVisible();
  expect(errors).toEqual([]);
});

test("B01: Indietro in simulazione chiede conferma e non perde le risposte", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await page.locator("#qchoices .choice").first().click();
  await page.goBack();
  await expect(page.locator("#quiz")).toBeVisible();
  await expect(page.locator("#quitConfirm")).toBeVisible();
  await expect.poll(() => hash(page)).toBe("#quiz");
  expect(await page.evaluate(() => Object.keys(__qz.R.ans).length)).toBe(1);
  expect(errors).toEqual([]);
});

test("Corso: Indietro passa da capitolo a indice a inizio; i pulsanti non lasciano voci doppie", async ({ page }) => {
  const errors = await openSite(page);
  await page.locator("#coOpen").click();
  await page.locator('[data-co="c06"]').click();
  await expect.poll(() => hash(page)).toBe("#corso/c06");
  await page.goBack();
  await expect(page.locator('[data-co="c06"]')).toBeVisible();
  await expect.poll(() => hash(page)).toBe("#corso");
  await page.goBack();
  await expect(page.locator("#home")).toBeVisible();
  // the in-app back button goes back in history instead of adding entries
  await page.locator("#coOpen").click();
  await page.locator("#coBack").click();
  await expect(page.locator("#home")).toBeVisible();
  await expect.poll(() => page.evaluate(() => history.state && history.state.d)).toBe(0);
  expect(errors).toEqual([]);
});

test("Mappa: Indietro torna alla scheda precedente, poi alla Mappa, poi all'inizio", async ({ page }) => {
  const errors = await openSite(page);
  await page.locator("#mapOpen").click();
  await page.waitForFunction(() => __qz.mapReady === true);
  await page.evaluate(() => __qz.mapSend({ type: "open", open: "tcp" }));
  await expect.poll(() => hash(page)).toBe("#mappa/tcp");
  await page.evaluate(() => __qz.mapSend({ type: "open", open: "udp" }));
  await expect.poll(() => hash(page)).toBe("#mappa/udp");
  await page.goBack();
  await expect.poll(() => hash(page)).toBe("#mappa/tcp");
  await expect.poll(() => page.evaluate(() => __qz.mapCur)).toBe("tcp");
  await page.goBack();
  await expect.poll(() => page.evaluate(() => __qz.mapCur)).toBe(null);
  await expect(page.locator("#mappa")).toBeVisible();
  await page.goBack();
  await expect(page.locator("#home")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Mappa aperta da un quiz: Indietro torna al quiz", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  await expect.poll(() => hash(page)).toBe("#quiz"); // the quiz entry is written on the next tick
  await page.evaluate(() => __qz.openMappa("tcp"));
  await expect.poll(() => hash(page)).toBe("#mappa/tcp");
  await page.goBack();
  await expect(page.locator("#quiz")).toBeVisible();
  expect(errors).toEqual([]);
});

test("Scena: Indietro chiude la scena; Chiudi non lascia voci in più", async ({ page }) => {
  const errors = await openSite(page);
  const id = await page.evaluate(() => Object.keys(__qz.SCENES)[0]);
  await page.evaluate(id => __qz.openScene(id, 0), id);
  await expect(page.locator("#scena")).toBeVisible();
  await expect.poll(() => hash(page)).toBe("#scena/" + id);
  await page.goBack();
  await expect(page.locator("#scena")).toBeHidden();
  await expect(page.locator("#home")).toBeVisible();
  await page.evaluate(id => __qz.openScene(id, 0), id);
  await expect.poll(() => hash(page)).toBe("#scena/" + id);
  await page.locator("#scBack").click();
  await expect.poll(() => hash(page)).toBe("");
  await expect.poll(() => page.evaluate(() => history.state && history.state.d)).toBe(0);
  expect(errors).toEqual([]);
});

test("Link diretti: #corso/c06 apre il capitolo, #quiz torna all'inizio", async ({ page }) => {
  const errors = await openSite(page);
  await page.goto("/#corso/c06");
  await expect(page.locator(".co-ch h1")).toBeVisible();
  expect(await page.evaluate(() => __qz.coCur)).toBe("c06");
  await page.goto("/#quiz");
  await expect(page.locator("#home")).toBeVisible();
  await expect.poll(() => hash(page)).toBe("");
  expect(errors).toEqual([]);
});

test("Scena nel capitolo: frecce e swipe cambiano passo; cambiare capitolo non rompe la scena", async ({ page }) => {
  const errors = await openSite(page);
  await page.goto("/#corso/c06");
  await page.locator(".c-scbtn").first().click();
  await expect(page.locator(".c-scene.on .scin")).toBeVisible();
  const i0 = await page.evaluate(() => __qz.SC.i);
  await page.keyboard.press("ArrowRight");
  expect(await page.evaluate(() => __qz.SC.i)).toBe(i0 + 1);
  await page.keyboard.press("ArrowLeft");
  expect(await page.evaluate(() => __qz.SC.i)).toBe(i0);
  // swipe left = next step
  await page.evaluate(() => {
    const el = document.querySelector(".c-scene.on .scin"), r = el.getBoundingClientRect(), y = r.top + 20;
    const t = x => new Touch({ identifier: 1, target: el, clientX: x, clientY: y });
    el.dispatchEvent(new TouchEvent("touchstart", { touches: [t(r.left + 250)], changedTouches: [t(r.left + 250)], bubbles: true }));
    el.dispatchEvent(new TouchEvent("touchend", { touches: [], changedTouches: [t(r.left + 100)], bubbles: true }));
  });
  expect(await page.evaluate(() => __qz.SC.i)).toBe(i0 + 1);
  // next chapter, then the overlay scene still works
  await page.evaluate(() => __qz.openCorso("c07"));
  const id = await page.evaluate(() => Object.keys(__qz.SCENES)[0]);
  await page.evaluate(id => __qz.openScene(id, 0), id);
  await expect(page.locator("#scena .scin")).toBeVisible();
  expect(errors).toEqual([]);
});
