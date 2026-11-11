// Regression tests for bugs listed in BUGS.md.
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");

test("B02: Esci in simulazione chiede conferma e non perde le risposte", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await page.locator("#qchoices .choice").first().click();
  await page.locator("#quit").click();
  // still in the simulation, with a confirm box
  await expect(page.locator("#quiz")).toBeVisible();
  await expect(page.locator("#quitConfirm")).toBeVisible();
  // "Continuo" closes the box and keeps the answer
  await page.locator("#quitNo").click();
  await expect(page.locator("#quitConfirm")).toBeHidden();
  expect(await page.evaluate(() => Object.keys(__qz.R.ans).length)).toBe(1);
  // "Consegno adesso" goes to the results and records the session
  await page.locator("#quit").click();
  await page.locator("#quitSubmit").click();
  await expect(page.locator("#results")).toBeVisible();
  expect(await page.evaluate(() => __qz.S.sessions.slice(-1)[0].sim)).toBe(1);
  expect(errors).toEqual([]);
});

test("B02: in simulazione si può uscire senza salvare, e senza risposte si esce subito", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await page.locator("#quit").click(); // no answers yet: no question
  await expect(page.locator("#home")).toBeVisible();
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await page.locator("#qchoices .choice").first().click();
  await page.locator("#quit").click();
  await page.locator("#quitDrop").click();
  await expect(page.locator("#home")).toBeVisible();
  expect(await page.evaluate(() => (__qz.S.sessions || []).length)).toBe(0);
  // the box is closed when a new simulation starts
  await toQuiz(page);
  await page.locator("#sims button").first().click();
  await expect(page.locator("#quitConfirm")).toBeHidden();
  expect(errors).toEqual([]);
});

test("B05: Esci a metà quiz conta solo le domande viste", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  await page.locator('#modes [data-m="rand"]').click();
  for (let i = 0; i < 3; i++) {
    const k = await page.evaluate(() => __qz.R.list[__qz.R.i].a);
    await page.locator(`#qchoices .choice[data-k="${k}"]`).click();
    await page.locator("#next").click();
  }
  // now on question 4 (seen, not answered): quit
  await page.locator("#quit").click();
  await expect(page.locator("#results")).toBeVisible();
  const s = await page.evaluate(() => __qz.S.sessions.slice(-1)[0]);
  expect(s.n).toBe(4);
  expect(s.g).toBe(3);
  expect(s.b).toBe(1);
  await expect(page.locator("#rlist details")).toHaveCount(4);
  await expect(page.locator("#rsub")).toContainText("Interrotto dopo 4 domande su 10");
  expect(errors).toEqual([]);
});

test("B08: la conferma di Azzera dice che vale su tutti i dispositivi e cosa resta", async ({ page }) => {
  await openSite(page);
  await page.locator("#reset").click();
  await expect(page.locator("#resetConfirm")).toContainText("su tutti i tuoi dispositivi");
  await expect(page.locator("#resetConfirm")).toContainText("restano");
  await expect(page.locator("#resetConfirm")).not.toContainText("su questo dispositivo");
});

test("B10: nessun carattere spurio ˙ nei testi dei quiz", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  await openSite(page);
  const bad = await page.evaluate(() => __qz.QUIZ.filter(q => JSON.stringify([q.q, q.o, q.x, q.e]).includes("˙")).map(q => q.n));
  expect(bad).toEqual([]);
});

test("B11: Salvati rispetta il filtro delle simulazioni tenute da parte", async ({ page }) => {
  await openSite(page);
  const [simQ, normQ] = await page.evaluate(() => [__qz.QUIZ.find(q => q.sim && !q.dup).n, __qz.QUIZ.find(q => !q.sim && !q.dup).n]);
  await page.evaluate(([a, b]) => { __qz.S.keepSim = true; __qz.S.sv = { [a]: { on: 1 }, [b]: { on: 1 } }; __qz.renderHome(); }, [simQ, normQ]);
  await toQuiz(page);
  await expect(page.locator('#modes [data-m="saved"] .count')).toHaveText("1 disponibili");
  await page.locator("#tabHome").click();
  await page.locator("#optSim").uncheck();
  await toQuiz(page);
  await expect(page.locator('#modes [data-m="saved"] .count')).toHaveText("2 disponibili");
});

// B13 did not reproduce any more (checked 10/11/2026): kept as a regression guard.
for (const fresh of [false, true]) {
  test(`B13: la prima sincronizzazione non riscrive dati remoti uguali${fresh ? " (dispositivo nuovo)" : ""}`, async ({ page }) => {
    await openSite(page);
    await toQuiz(page);
    await page.locator('#modes [data-m="rand"]').click();
    await page.locator("#qchoices .choice").first().click();
    await page.waitForTimeout(1200); // first push of the new answer
    if (fresh) await page.evaluate(() => localStorage.removeItem("quizReti.v1"));
    await page.addInitScript(() => {
      window.__writes = 0;
      const set = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { if (String(k).startsWith("claudeStub:data/")) window.__writes++; return set.call(this, k, v); };
    });
    await page.reload();
    await expect(page.locator("#syncNote")).toHaveText("Progressi sincronizzati su tutti i tuoi dispositivi.");
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => window.__writes)).toBe(0);
    // sanity check: a real change is written
    await page.evaluate(() => { __qz.S.sv = { 5: { on: true, at: Date.now() } }; __qz.save(); });
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => window.__writes)).toBe(1);
  });
}

test("B09: niente due punti nelle spiegazioni dei quiz (e, x)", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check");
  await openSite(page);
  // a colon inside a token (http://, 10:00, ff:ff) is not punctuation
  const bad = await page.evaluate(() => __qz.QUIZ.filter(q => [q.e || "", ...Object.values(q.x || {})].some(t => /:(\s|$)/.test(t))).map(q => q.n));
  expect(bad).toEqual([]);
});

// B12: challenge mode, always on, with a mix of weak / due / new quizzes.
test("B12: la modalità sfida è attiva anche senza errori e spiega il mix", async ({ page }) => {
  const errors = await openSite(page);
  await toQuiz(page);
  const hard = page.locator('#modes [data-m="hard"]');
  await expect(hard).toBeEnabled();
  await expect(hard).toContainText("0 dove sbagli · 0 da ripassare · 10 nuovi");
  await hard.click();
  await expect(page.locator("#quiz")).toBeVisible();
  expect(errors).toEqual([]);
});

test("B12: mix 50/30/20, intervalli di ripasso e massimo 3 quiz per argomento ogni 10", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data test");
  await openSite(page);
  const r = await page.evaluate(() => {
    const day = 864e5, now = Date.now(), all = __qz.pool();
    __qz.S.h = {};
    // 20 weak (last wrong), 20 right once 2 days ago (due after 1 day), 20 right once 12 hours ago (not due)
    all.slice(0, 20).forEach(q => __qz.S.h[q.n] = { ok: 0, ko: 1, last: "ko", at: now - day });
    all.slice(20, 40).forEach(q => __qz.S.h[q.n] = { ok: 1, ko: 0, last: "ok", at: now - 2 * day });
    all.slice(40, 60).forEach(q => __qz.S.h[q.n] = { ok: 1, ko: 0, last: "ok", at: now - day / 2 });
    const weak = new Set(all.slice(0, 20).map(q => q.n)), due = new Set(all.slice(20, 40).map(q => q.n));
    const notDue = new Set(all.slice(40, 60).map(q => q.n));
    const runs = [];
    for (let i = 0; i < 30; i++) {
      const list = __qz.challengePick(all, 10), per = {};
      list.forEach(q => per[q.t] = (per[q.t] || 0) + 1);
      runs.push({
        len: list.length, uniq: new Set(list.map(q => q.n)).size, mix: list.mix,
        weak: list.filter(q => weak.has(q.n)).length, due: list.filter(q => due.has(q.n)).length,
        notDue: list.filter(q => notDue.has(q.n)).length,
        fresh: list.filter(q => !__qz.S.h[q.n]).length, maxTopic: Math.max(...Object.values(per))
      });
    }
    // fallback: no history at all but only 4 quizzes in total -> still returns them
    __qz.S.h = {};
    const few = __qz.challengePick(all.slice(0, 4), 10);
    return { runs, few: few.length };
  });
  for (const x of r.runs) {
    expect(x.len).toBe(10);
    expect(x.uniq).toBe(10);
    expect(x.mix).toEqual({ weak: 5, due: 3, new: 2 });
    expect([x.weak, x.due, x.fresh, x.notDue]).toEqual([5, 3, 2, 0]);
    expect(x.maxTopic).toBeLessThanOrEqual(3);
  }
  expect(r.few).toBe(4);
});

test("B12: un quiz sbagliato torna subito, uno giusto più volte aspetta di più", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data test");
  await openSite(page);
  const r = await page.evaluate(() => {
    const day = 864e5, now = Date.now(), [a, b, c] = __qz.pool();
    __qz.S.h = {
      [a.n]: { ok: 3, ko: 0, last: "ok", at: now - 5 * day },  // streak 3 -> waits 7 days: not due
      [b.n]: { ok: 3, ko: 0, last: "ok", at: now - 8 * day },  // due
      [c.n]: { ok: 3, ko: 1, last: "ko", at: now - day / 24 }   // wrong last time: weak
    };
    const m = __qz.challengePick([a, b, c], 3).mix;
    const only = __qz.challengePick([a, b, c], 1);
    return { m, only: only[0].n === c.n };
  });
  expect(r.m).toEqual({ weak: 1, due: 2, new: 0 }); // the not-due one fills in as early review
  expect(r.only).toBe(true);
});
