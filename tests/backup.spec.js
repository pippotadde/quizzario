// Phase 6.3: export / import progress as a JSON file.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { openSite } = require("./helpers");

test("Esporta su claude.ai usa la capacità downloads con un file JSON", async ({ page }) => {
  const errors = await openSite(page);
  await page.evaluate(() => { __qz.setHist(5, { ok: 1, ko: 0, last: "ok", at: Date.now() }); });
  await page.locator("#exportBtn").click();
  await expect(page.locator(".toast")).toContainText("salvato");
  const saves = await page.evaluate(() => window.__stubSaves);
  expect(saves).toHaveLength(1);
  expect(saves[0].filename).toMatch(/^quiz-reti-progressi-\d{4}-\d{2}-\d{2}\.json$/);
  const j = JSON.parse(saves[0].data);
  expect(j.app).toBe("quizReti");
  expect(j.data.h["5"].n.legacy.ok).toBe(1);
  expect(errors).toEqual([]);
});

test("Esporta: se chi guarda rifiuta, lo dice e non scarica niente", async ({ page }) => {
  const errors = await openSite(page, { stub: { downloads: "declined" } });
  await page.locator("#exportBtn").click();
  await expect(page.locator(".toast")).toContainText("annullata");
  expect(await page.evaluate(() => window.__stubSaves)).toBeUndefined();
  expect(errors).toEqual([]);
});

test("Esporta fuori da claude.ai scarica un file JSON con i progressi", async ({ page }) => {
  const errors = await openSite(page, { stub: { noRuntime: true } });
  await page.evaluate(() => { __qz.setHist(5, { ok: 1, ko: 0, last: "ok", at: Date.now() }); });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#exportBtn").click()]);
  expect(dl.suggestedFilename()).toMatch(/^quiz-reti-progressi-\d{4}-\d{2}-\d{2}\.json$/);
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(j.app).toBe("quizReti");
  expect(j.data.h["5"].n.legacy.ok).toBe(1);
  expect(j.data.ver).toBe(2);
  expect(errors).toEqual([]);
});

test("Importa unisce i progressi del file a quelli che ci sono", async ({ page }) => {
  const errors = await openSite(page);
  const now = Date.now();
  await page.evaluate(now => { __qz.setHist(5, { ok: 1, ko: 0, last: "ok", at: now }); }, now);
  const file = { app: "quizReti", exported: now, data: { ver: 1, h: { 7: { ok: 0, ko: 2, last: "ko", at: now - 1000 } }, cs: { c06: now }, sessions: [{ at: now - 5000, label: "Quiz a caso", n: 10, g: 5, w: 3, b: 2, pts: 4, min: 3 }] } };
  await page.locator("#importFile").setInputFiles({ name: "p.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.locator(".toast")).toContainText("Progressi importati");
  const s = await page.evaluate(() => ({ h5: __qz.hist(5).ok, h7: __qz.hist(7).ko, cs: !!__qz.S.cs.c06, n: __qz.sessions().length }));
  expect(s).toEqual({ h5: 1, h7: 2, cs: true, n: 1 });
  // saved locally too
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("quizReti.v1")).h[7].n.legacy.ko)).toBe(2);
  expect(errors).toEqual([]);
});

test("Importa un file non valido non tocca i progressi", async ({ page }) => {
  const errors = await openSite(page);
  await page.evaluate(() => { __qz.setHist(5, { ok: 1, ko: 0, last: "ok", at: Date.now() }); });
  const before = await page.evaluate(() => JSON.stringify(__qz.S.h));
  for (const body of ["non è json", JSON.stringify({ foo: 1 }), JSON.stringify({ data: { h: [] } })]) {
    await page.locator("#importFile").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(body) });
    await expect(page.locator(".toast").last()).toContainText("File non valido");
  }
  expect(await page.evaluate(() => JSON.stringify(__qz.S.h))).toBe(before);
  expect(errors).toEqual([]);
});

// ---- per subject (Task 2.3) ----
const { blockFonts, collectErrors } = require("./helpers");

// Open the site in Fisica 2 (the config saves "reti" by default).
async function openFis2(page) {
  await blockFonts(page);
  await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  return errors;
}

const importFile = (page, body) => page.locator("#importFile").setInputFiles({ name: "p.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(body)) });
const S7 = { ver: 1, h: { 7: { ok: 0, ko: 2, last: "ko", at: Date.now() - 1000 } }, cs: {}, sessions: [] };

test("Esporta in Fisica 2 usa il tag quizFis2", async ({ page }) => {
  const errors = await openFis2(page);
  await page.locator("#exportBtn").click();
  await expect(page.locator(".toast")).toContainText("salvato");
  const saves = await page.evaluate(() => window.__stubSaves);
  expect(JSON.parse(saves[0].data).app).toBe("quizFis2");
  expect(errors).toEqual([]);
});

test("Importa in Fisica 2 un file di Reti viene rifiutato", async ({ page }) => {
  const errors = await openFis2(page);
  const before = await page.evaluate(() => JSON.stringify(__qz.S));
  await importFile(page, { app: "quizReti", exported: Date.now(), data: S7 });
  await expect(page.locator(".toast").last()).toHaveText("Questo file è di Reti: apri Reti per importarlo");
  expect(await page.evaluate(() => JSON.stringify(__qz.S))).toBe(before);
  // a bare S (old Reti export) is refused too
  await importFile(page, S7);
  await expect(page.locator(".toast").last()).toHaveText("Questo file è di Reti: apri Reti per importarlo");
  expect(await page.evaluate(() => JSON.stringify(__qz.S))).toBe(before);
  expect(errors).toEqual([]);
});

test("Importa in Fisica 2 un file di Fisica 2 unisce i progressi", async ({ page }) => {
  const errors = await openFis2(page);
  await importFile(page, { app: "quizFis2", exported: Date.now(), data: S7 });
  await expect(page.locator(".toast").last()).toContainText("Progressi importati");
  expect(await page.evaluate(() => __qz.hist(7).ko)).toBe(2);
  expect(errors).toEqual([]);
});

test("Importa in Reti un file di Fisica 2 viene rifiutato", async ({ page }) => {
  const errors = await openSite(page);
  const before = await page.evaluate(() => JSON.stringify(__qz.S));
  await importFile(page, { app: "quizFis2", exported: Date.now(), data: S7 });
  await expect(page.locator(".toast").last()).toHaveText("Questo file è di Fisica 2: apri Fisica 2 per importarlo");
  expect(await page.evaluate(() => JSON.stringify(__qz.S))).toBe(before);
  expect(errors).toEqual([]);
});

test("Importa in Reti un vecchio file senza tag (S nuda) funziona ancora", async ({ page }) => {
  const errors = await openSite(page);
  await importFile(page, S7);
  await expect(page.locator(".toast").last()).toContainText("Progressi importati");
  expect(await page.evaluate(() => __qz.hist(7).ko)).toBe(2);
  expect(errors).toEqual([]);
});
