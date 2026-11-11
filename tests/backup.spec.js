// Phase 6.3: export / import progress as a JSON file.
const { test, expect } = require("@playwright/test");
const fs = require("fs");
const { openSite } = require("./helpers");

test("Esporta su claude.ai usa la capacità downloads con un file JSON", async ({ page }) => {
  const errors = await openSite(page);
  await page.evaluate(() => { __qz.S.h[5] = { ok: 1, ko: 0, last: "ok", at: Date.now() }; __qz.save(); });
  await page.locator("#exportBtn").click();
  await expect(page.locator(".toast")).toContainText("salvato");
  const saves = await page.evaluate(() => window.__stubSaves);
  expect(saves).toHaveLength(1);
  expect(saves[0].filename).toMatch(/^quiz-reti-progressi-\d{4}-\d{2}-\d{2}\.json$/);
  const j = JSON.parse(saves[0].data);
  expect(j.app).toBe("quizReti");
  expect(j.data.h["5"].ok).toBe(1);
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
  await page.evaluate(() => { __qz.S.h[5] = { ok: 1, ko: 0, last: "ok", at: Date.now() }; __qz.save(); });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#exportBtn").click()]);
  expect(dl.suggestedFilename()).toMatch(/^quiz-reti-progressi-\d{4}-\d{2}-\d{2}\.json$/);
  const j = JSON.parse(fs.readFileSync(await dl.path(), "utf8"));
  expect(j.app).toBe("quizReti");
  expect(j.data.h["5"].ok).toBe(1);
  expect(j.data.ver).toBe(1);
  expect(errors).toEqual([]);
});

test("Importa unisce i progressi del file a quelli che ci sono", async ({ page }) => {
  const errors = await openSite(page);
  const now = Date.now();
  await page.evaluate(now => { __qz.S.h[5] = { ok: 1, ko: 0, last: "ok", at: now }; __qz.save(); }, now);
  const file = { app: "quizReti", exported: now, data: { ver: 1, h: { 7: { ok: 0, ko: 2, last: "ko", at: now - 1000 } }, cs: { c06: now }, sessions: [{ at: now - 5000, label: "Quiz a caso", n: 10, g: 5, w: 3, b: 2, pts: 4, min: 3 }] } };
  await page.locator("#importFile").setInputFiles({ name: "p.json", mimeType: "application/json", buffer: Buffer.from(JSON.stringify(file)) });
  await expect(page.locator(".toast")).toContainText("Progressi importati");
  const s = await page.evaluate(() => ({ h5: __qz.S.h[5].ok, h7: __qz.S.h[7].ko, cs: !!__qz.S.cs.c06, n: __qz.S.sessions.length }));
  expect(s).toEqual({ h5: 1, h7: 2, cs: true, n: 1 });
  // saved locally too
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("quizReti.v1")).h[7].ko)).toBe(2);
  expect(errors).toEqual([]);
});

test("Importa un file non valido non tocca i progressi", async ({ page }) => {
  const errors = await openSite(page);
  await page.evaluate(() => { __qz.S.h[5] = { ok: 1, ko: 0, last: "ok", at: Date.now() }; __qz.save(); });
  const before = await page.evaluate(() => JSON.stringify(__qz.S.h));
  for (const body of ["non è json", JSON.stringify({ foo: 1 }), JSON.stringify({ data: { h: [] } })]) {
    await page.locator("#importFile").setInputFiles({ name: "x.json", mimeType: "application/json", buffer: Buffer.from(body) });
    await expect(page.locator(".toast").last()).toContainText("File non valido");
  }
  expect(await page.evaluate(() => JSON.stringify(__qz.S.h))).toBe(before);
  expect(errors).toEqual([]);
});
