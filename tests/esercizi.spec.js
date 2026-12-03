// G6 Task 3: the «Esercizi» screen of Fisica 2 (class exercises), its tab, Oggi row, Corso link and hashes.
// The numeric answer path is tested on real content: problem 2.1 (a), σ = 8.85·10⁻⁸ C/m² (slide 3.2 p. 3).
const { test, expect } = require("@playwright/test");
const { openSite, blockFonts, collectErrors } = require("./helpers");
const { check } = require("./audit-lib");

const SHOTS_DIR = ".superpowers/sdd/2026-11-25-fisica2-esercizi/shots-t4";
const SIGMA = "Risultato (a) in C/m²";

async function openFis2(page, opts = {}) {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = await openSite(page, opts);
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  return errors;
}
async function open21(page) {
  await page.evaluate(() => __qz.openEsercizi("2.1"));
  await expect(page.locator("#exBody h1")).toHaveText("Problema 2.1 · Elettrostatica");
}

test("Reti has no Esercizi tab", async ({ page }) => {
  const errors = await openSite(page);
  await expect(page.locator("#subjBtn")).toContainText("Reti");
  await expect(page.locator("#exOpen")).toBeHidden();
  await expect(page.locator("#mapOpen")).toBeVisible();
  await expect(page.locator('#todo [data-m="ex"]')).toHaveCount(0);
  await page.evaluate(() => { location.hash = "#esercizi"; });
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#esercizi")).toBeHidden();
  expect(errors).toEqual([]);
});

test("Fisica 2 tab opens the list with 3.5", async ({ page }) => {
  const errors = await openFis2(page);
  await expect(page.locator("#exOpen")).toBeVisible();
  await page.locator("#exOpen").click();
  await expect(page.locator("#esercizi")).toBeVisible();
  await expect(page.locator("#exOpen")).toHaveAttribute("aria-current", "page");
  await expect(page).toHaveURL(/#esercizi$/);
  await expect(page.locator("#exBody .ex-deck h2").first()).toHaveText("Elettrostatica (slide 3.2)");
  await expect(page.locator("#exBody .ex-deck")).toHaveCount(4);
  await expect(page.locator("#exBody .ex-row")).toHaveCount(48);
  const row = page.locator('#exBody .ex-row[data-ex="3.5"]');
  await expect(row).toContainText("Problema 3.5 · ");
  await expect(row).toBeEnabled();
  await expect(page.locator("#exBody .ex-filt button")).toHaveText(["Tutti", "Da fare", "Da rifare"]);
  await row.click();
  await expect(page.locator("#exBody h1")).toHaveText("Problema 3.5 · Elettrostatica");
  await expect(page).toHaveURL(/#esercizi\/3\.5$/);
  // fast path: statement, figure, answer boxes and the three helps at once; nothing of the solution yet
  await expect(page.locator("#exBody .ex-fig svg")).toBeVisible();
  await expect(page.locator("#exBody .ex-part")).toHaveCount(2);
  await expect(page.locator("#exBody .ex-help button")).toHaveText(["Indizio", "Passo per passo", "Mostra tutta la soluzione"]);
  await expect(page.locator("#exBody .ex-step")).toHaveCount(0);
  await expect(page.locator("#exBody")).not.toContainText("$");
  // a formula result: shown on request, then self-assessed
  await page.locator('#exBody .ex-part[data-k="a"] button', { hasText: "Vedi il risultato" }).click();
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb math').first()).toBeVisible();
  await expect(page.locator('#exBody .ex-part[data-k="a"] [data-self]')).toHaveText(["Mi torna", "Non mi torna"]);
  await page.locator('#exBody .ex-part[data-k="a"] [data-self="ok"]').click();
  await expect(page.locator('#exBody .ex-part[data-k="a"] [data-self="ok"]')).toHaveAttribute("aria-pressed", "true");
  expect(errors).toEqual([]);
});

test("right number → Giusto", async ({ page }) => {
  const errors = await openFis2(page);
  await open21(page);
  const inp = page.getByLabel(SIGMA);
  await expect(inp).toHaveAttribute("inputmode", "decimal");
  await inp.fill("8,85·10^-8");
  await page.locator('#exBody .ex-part[data-k="a"] button', { hasText: "Controlla" }).click();
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb')).toContainText("Giusto");
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb')).toContainText("8.85");
  // Enter checks too (MNV's 8.86 is within tolerance)
  await inp.fill("8.86e-8");
  await inp.press("Enter");
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb')).toContainText("Giusto");
  expect(errors).toEqual([]);
});

test("wrong by 10 → potenze di 10 hint", async ({ page }) => {
  const errors = await openFis2(page);
  await open21(page);
  await page.getByLabel(SIGMA).fill("8,85·10^-7");
  await page.locator('#exBody .ex-part[data-k="a"] button', { hasText: "Controlla" }).click();
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb')).toContainText("Sbagliato, sei molto lontano: controlla le potenze di 10");
  await page.getByLabel(SIGMA).fill("-8,85·10^-8");
  await page.locator('#exBody .ex-part[data-k="a"] button', { hasText: "Controlla" }).click();
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb')).toContainText("Sbagliato, sei molto lontano: controlla il segno");
  expect(errors).toEqual([]);
});

test("feedback: a percentage up to 100 %, «molto lontano» beyond", async ({ page }) => {
  const errors = await openFis2(page);
  await open21(page);
  const fb = page.locator('#exBody .ex-part[data-k="a"] .ex-fb'), go = page.locator('#exBody .ex-part[data-k="a"] button', { hasText: "Controlla" });
  // σ = 8.85·10⁻⁸: 9.5 is 7 % off, 17 is 92 % off, 1 is millions of % off
  await page.getByLabel(SIGMA).fill("9,5·10^-8");
  await go.click();
  await expect(fb).toContainText("Sbagliato, sei lontano del 7 %");
  await page.getByLabel(SIGMA).fill("17·10^-8");
  await go.click();
  await expect(fb).toContainText("Sbagliato, sei lontano del 92 %");
  await page.getByLabel(SIGMA).fill("1");
  await go.click();
  await expect(fb).toContainText("Sbagliato, sei molto lontano");
  await expect(fb).not.toContainText("%");
  expect(errors).toEqual([]);
});

test("garbage → Scrivi un numero", async ({ page }) => {
  const errors = await openFis2(page);
  await open21(page);
  await page.getByLabel(SIGMA).fill("boh");
  await page.locator('#exBody .ex-part[data-k="a"] button', { hasText: "Controlla" }).click();
  await expect(page.locator('#exBody .ex-part[data-k="a"] .ex-fb')).toContainText("Scrivi un numero, ad esempio 4,5·10^4");
  expect(errors).toEqual([]);
});

test("step by step reveals one step at a time, then all", async ({ page }) => {
  const errors = await openFis2(page);
  await page.goto("/#esercizi/3.5");
  await expect(page.locator("#exBody h1")).toHaveText("Problema 3.5 · Elettrostatica");
  const n = await page.evaluate(() => __qz.EXERCISES.find(e => e.id === "3.5").steps.length);
  expect(n).toBeGreaterThanOrEqual(3);
  await page.locator("#exBody .ex-help button", { hasText: "Indizio" }).click();
  await expect(page.locator("#exBody .ex-hint")).toBeVisible();
  const stepBtn = page.locator("#exBody .ex-help [data-h=step]");
  await stepBtn.click();
  await expect(page.locator("#exBody .ex-step")).toHaveCount(1);
  await expect(stepBtn).toHaveText(`Passo successivo (2 di ${n})`);
  await expect(page.locator("#exBody .ex-step details summary")).toHaveText("Perché?");
  await stepBtn.click();
  await expect(page.locator("#exBody .ex-step")).toHaveCount(2);
  await expect(stepBtn).toHaveText(`Passo successivo (3 di ${n})`);
  await page.locator("#exBody .ex-help button", { hasText: "Mostra tutta la soluzione" }).click();
  await expect(page.locator("#exBody .ex-step")).toHaveCount(n);
  // the source line appears with the full solution (its text is private content: only its shape is checked)
  await expect(page.locator("#exBody .ex-src")).toHaveText(/^Fonte slide \d+\.\d+ p\. \d+, MNV prob\. \d+\.\d+ /);
  // «Perché?» opens a list of reasons
  await page.locator("#exBody .ex-step summary").first().click();
  await expect(page.locator("#exBody .ex-step details li").first()).toBeVisible();
  // opening helps never blocks «Fatto da solo»
  await expect(page.locator('#exBody .ex-mark [data-r="solo"]')).toBeEnabled();
  expect(errors).toEqual([]);
});

test("mark Da rifare → Oggi row shows 1 da rifare, survives reload", async ({ page }) => {
  const errors = await openFis2(page);
  await expect(page.locator('#todo [data-m="ex"]')).toContainText("Esercizi d'aula");
  await expect(page.locator('#todo [data-m="ex"]')).toContainText("0 da rifare · 0 fatti su 48");
  await page.goto("/#esercizi/3.5");
  const redo = page.locator('#exBody .ex-mark [data-r="rifare"]');
  await redo.click();
  await expect(redo).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#exBody .ex-head .ex-chip")).toHaveText("Da rifare");
  await page.locator("#tabHome").click();
  await expect(page.locator('#todo [data-m="ex"]')).toContainText("1 da rifare · 0 fatti su 48");
  // the URL follows the screen a moment later (navSync); reloading before that would reopen 3.5
  await expect(page).not.toHaveURL(/#esercizi/);
  await page.reload();
  await expect(page.locator('#todo [data-m="ex"]')).toContainText("1 da rifare · 0 fatti su 48");
  // the row opens the list filtered on «Da rifare»
  await page.locator('#todo [data-m="ex"]').click();
  await expect(page.locator("#esercizi")).toBeVisible();
  await expect(page.locator('#exBody .ex-filt [aria-pressed="true"]')).toHaveText("Da rifare");
  await expect(page.locator("#exBody .ex-row")).toHaveCount(1);
  await expect(page.locator('#exBody .ex-row[data-ex="3.5"] .ex-chip')).toHaveText("Da rifare");
  // tapping the selected mark again clears it
  await page.locator('#exBody .ex-row[data-ex="3.5"]').click();
  await page.locator('#exBody .ex-mark [data-r="rifare"]').click();
  await expect(page.locator('#exBody .ex-mark [aria-pressed="true"]')).toHaveCount(0);
  expect(await page.evaluate(() => __qz.S.ex["3.5"].r)).toBe("");
  // «Fatto da solo» counts as done
  await page.locator('#exBody .ex-mark [data-r="solo"]').click();
  await page.locator("#tabHome").click();
  await expect(page.locator('#todo [data-m="ex"]')).toContainText("0 da rifare · 1 fatto su 48");
  expect(errors).toEqual([]);
});

test("chapter f03 end links to its exercises", async ({ page }) => {
  const errors = await openFis2(page);
  await page.evaluate(() => __qz.openCorso("f03"));
  const box = page.locator("#coBody .co-try.ex-try");
  await expect(box).toHaveCount(1);
  await expect(box).toContainText("Esercizi d'aula di questo capitolo · 12");
  await box.locator("button").click();
  await expect(page.locator("#esercizi")).toBeVisible();
  await expect(page.locator('#exBody .ex-deck[data-deck="3.2"]')).toBeInViewport();
  // other chapters without exercises: no box
  await page.evaluate(() => __qz.openCorso("f01"));
  await expect(page.locator("#coBody .ex-try")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("esercizi: no overflow on phone, all helps open", async ({ page }, info) => {
  const errors = await openFis2(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.locator("#exOpen").click();
  const P = [...await check(page, "ex-list", info, null, SHOTS_DIR)];
  await page.locator('#exBody .ex-row[data-ex="2.1"]').click();
  await page.locator("#exBody .ex-help button", { hasText: "Indizio" }).click();
  await page.locator("#exBody .ex-help button", { hasText: "Mostra tutta la soluzione" }).click();
  for (const b of await page.locator("#exBody .ex-part button", { hasText: "Vedi il risultato" }).all()) await b.click();
  await page.evaluate(() => document.querySelectorAll("#exBody details").forEach(d => { d.open = true; }));
  expect(await page.locator("#exBody details:not([open])").count()).toBe(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  P.push(...await check(page, "ex-21", info, null, SHOTS_DIR));
  expect(P).toEqual([]);
  expect(errors).toEqual([]);
});

test("#esercizi/3.5 deep link and Back", async ({ page }) => {
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  await blockFonts(page);
  const errors = collectErrors(page);
  // the link opened directly: the exercise; «Indietro» goes to the list, browser Back returns to the exercise
  await page.goto("/#esercizi/3.5");
  await expect(page.locator("#esercizi")).toBeVisible();
  await expect(page.locator("#exBody h1")).toHaveText("Problema 3.5 · Elettrostatica");
  await page.locator("#exBack").click();
  await expect(page).toHaveURL(/#esercizi$/);
  await expect(page.locator('#exBody .ex-row[data-ex="3.5"]')).toBeVisible();
  await page.goBack();
  await expect(page).toHaveURL(/#esercizi\/3\.5$/);
  await expect(page.locator("#exBody h1")).toHaveText("Problema 3.5 · Elettrostatica");
  // from the tab: list, exercise, browser Back to the list, «Indietro» to Oggi
  await page.locator("#tabHome").click();
  await page.locator("#exOpen").click();
  await page.locator('#exBody .ex-row[data-ex="3.5"]').click();
  await expect(page).toHaveURL(/#esercizi\/3\.5$/);
  await page.goBack();
  await expect(page).toHaveURL(/#esercizi$/);
  await expect(page.locator("#exBody .ex-row").first()).toBeVisible();
  await page.locator("#exBack").click();
  await expect(page.locator("#home")).toBeVisible();
  // an unknown id falls back to the list
  await page.goto("/#esercizi/99.9");
  await expect(page.locator("#exBody .ex-row").first()).toBeVisible();
  expect(errors).toEqual([]);
});
