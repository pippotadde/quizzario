// "Segnala domanda": report a quiz as wrong or unclear, with an optional note, saved in S.rp and synced.
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");
const DOC = "claudeStub:data/users/dev-user/quizRetiProgress";

async function openQuiz(page) {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#topics button").first().click();
  await expect(page.locator("#quiz")).toBeVisible();
  return errors;
}

test("segnala: scegli il tipo, scrivi una nota, resta nei progressi e si sincronizza", async ({ page }) => {
  const errors = await openQuiz(page);
  const n = await page.evaluate(() => __qz.R.list[__qz.R.i].n);
  const open = page.locator("#rpOpen");
  await expect(open).toHaveText("⚑ Segnala");
  await open.click();
  await expect(page.locator("#qrep")).toBeVisible();
  // claude.ai build: Filippo reads the reports from his document (the web build has its own text, B15)
  await expect(page.locator("#qrep .rep-i")).toHaveText("Resta nei tuoi progressi: Claude la legge quando corregge i quiz.");
  await expect(page.locator("#report")).toHaveText("Copia il riepilogo per Claude");
  await expect(open).toHaveAttribute("aria-expanded", "true");
  await expect(page.locator("#qrepSend")).toBeDisabled();
  await page.locator('[data-rk="err"]').click();
  await expect(page.locator('[data-rk="err"]')).toHaveAttribute("aria-pressed", "true");
  // typing letters in the note must not answer the quiz (A–D shortcuts)
  await page.locator("#qrepNote").fill("");
  await page.locator("#qrepNote").pressSequentially("A secondo le slide è B");
  expect(await page.evaluate(() => __qz.R.ans[__qz.R.list[__qz.R.i].n])).toBeUndefined();
  await page.locator("#qrepSend").click();
  await expect(page.locator("#qrep")).toBeHidden();
  await expect(open).toHaveText("⚑ Segnalata");
  await expect(open).toHaveAttribute("aria-pressed", "true");
  await expect(open).toBeFocused();
  expect(await page.evaluate(n => __qz.S.rp[n], n)).toMatchObject({ k: "err", note: "A secondo le slide è B", v: 1 });
  await page.waitForFunction(([k, n]) => { const d = JSON.parse(localStorage.getItem(k) || "null"); return d && d.rp && d.rp[n] && d.rp[n].k === "err"; }, [DOC, String(n)]);
  // reopen: the form shows the report; change it, then remove it
  await open.click();
  await expect(page.locator("#qrepNote")).toHaveValue("A secondo le slide è B");
  await expect(page.locator("#qrepSend")).toHaveText("Aggiorna");
  await page.locator('[data-rk="unclear"]').click();
  await page.locator("#qrepSend").click();
  expect(await page.evaluate(n => __qz.S.rp[n].k, n)).toBe("unclear");
  await open.click();
  await page.locator("#qrepDel").click();
  await expect(open).toHaveText("⚑ Segnala");
  expect(await page.evaluate(n => __qz.S.rp[n], n)).toMatchObject({ k: "", note: "", v: 3 });
  expect(errors).toEqual([]);
});

test("segnala: Esc e Annulla chiudono senza salvare, la domanda dopo riparte chiusa", async ({ page }) => {
  await openQuiz(page);
  await page.locator("#rpOpen").click();
  await page.locator('[data-rk="err"]').click();
  await page.keyboard.press("Escape");
  await expect(page.locator("#qrep")).toBeHidden();
  await page.locator("#rpOpen").click();
  await page.locator("#qrepNo").click();
  await expect(page.locator("#qrep")).toBeHidden();
  expect(await page.evaluate(() => Object.keys(__qz.S.rp).length)).toBe(0);
  await page.locator("#rpOpen").click();
  await page.locator("#qchoices button").first().click();
  await page.locator("#next").click();
  await expect(page.locator("#qrep")).toBeHidden();
  await expect(page.locator("#rpOpen")).toHaveAttribute("aria-expanded", "false");
});

test("segnala: non c'è durante una simulazione", async ({ page }) => {
  await openSite(page);
  await toQuiz(page);
  await page.locator('#sims [data-s="1"]').click();
  await expect(page.locator("#quiz")).toBeVisible();
  await expect(page.locator("#rpOpen")).toHaveCount(0);
});
