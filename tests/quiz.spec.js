// Every quiz renders question, options and explanation (e, x, ng) with working Mappa and scene buttons.
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");

test("ogni quiz si apre con domanda, opzioni e spiegazione", async ({ page }, info) => {
  test.skip(info.project.name !== "pc", "data check, one viewport is enough");
  const errors = await openSite(page);
  const problems = await page.evaluate(() => {
    const out = [];
    for (const q of __qz.QUIZ) {
      __qz.start([q], { label: "test" });
      const keys = Object.keys(q.o);
      if (document.getElementById("qtext").textContent !== q.q) out.push(q.n + " question text");
      if (document.getElementById("qchoices").querySelectorAll(".choice").length !== keys.length) out.push(q.n + " options count");
      const wrong = keys.find(k => k !== q.a);
      __qz.answer(wrong);
      const sol = document.getElementById("qafter").querySelector("[data-sol]");
      if (!sol) { out.push(q.n + " no 'Mostra la spiegazione'"); continue; }
      sol.click();
      const sols = document.getElementById("qafter").querySelector(".sols");
      if (sols.hidden) out.push(q.n + " explanation hidden");
      if (q.e && !sols.textContent.includes(q.e)) out.push(q.n + " missing e");
      const wy = sols.querySelectorAll(".wy");
      if (wy.length !== keys.length) out.push(q.n + " x rows " + wy.length);
      wy.forEach(r => { const k = r.querySelector(".l").textContent; if (!r.textContent.includes(q.x[k])) out.push(q.n + " x " + k); });
      if (!sols.querySelector(".wy.mine")) out.push(q.n + " 'la tua' not marked");
      if (q.ng && !sols.textContent.includes(q.ng[0])) out.push(q.n + " ng label");
      const mpBtn = sols.querySelector("[data-mp]");
      if (!mpBtn || mpBtn.dataset.mp !== q.mp) out.push(q.n + " mappa button");
      const scBtn = sols.querySelector("[data-sc]");
      if (q.sc && !scBtn) out.push(q.n + " scene button missing");
      if (scBtn) {
        scBtn.click();
        if (document.getElementById("scena").hidden) out.push(q.n + " scene not opened");
        else if (__qz.SC.sc.id !== q.sc.id || __qz.SC.i !== q.sc.step) out.push(q.n + ` scene ${__qz.SC.sc.id}#${__qz.SC.i} expected ${q.sc.id}#${q.sc.step}`);
        else if (!document.getElementById("scCap").querySelector(".scnote")) out.push(q.n + " scene note missing");
        __qz.scClose();
      }
    }
    return out;
  });
  expect(problems).toEqual([]);
  // the Mappa button really opens the right card (sample a few)
  for (const n of [1, 77, 150, 300]) {
    await page.evaluate(n => { __qz.start([__qz.BY[n]], { label: "t" }); __qz.answer(Object.keys(__qz.BY[n].o).find(k => k !== __qz.BY[n].a)); document.getElementById("qafter").querySelector("[data-sol]").click(); }, n);
    await page.locator("#qafter [data-mp]").click();
    await page.waitForFunction(() => __qz.mapReady === true);
    const mp = await page.evaluate(n => __qz.BY[n].mp, n);
    await expect(page.frameLocator("#mappa iframe").locator(".phead h2")).toHaveText(await page.evaluate(mp => __qz.MPT[mp], mp));
    await page.locator("#mapBack").click();
    // Back from the Mappa is history.back(): its popstate must land before the next quiz starts,
    // or route() reads it as Back during that quiz and ends it.
    await expect(page).not.toHaveURL(/#mappa/);
  }
  expect(errors).toEqual([]);
});

/* ---------- exam simulation per subject (Task 2.4) ---------- */
// Open the site as Reti (config default), then switch the saved subject to Fisica 2 and reload.
async function openFisica2(page, opts) {
  const errors = await openSite(page, opts);
  await page.evaluate(() => localStorage.setItem("quizApp.subject", "fisica2"));
  await page.reload();
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  return errors;
}

test("Fisica 2 with verified quizzes: the simulation starts from the button with only verified quizzes", async ({ page }) => {
  const errors = await openFisica2(page);
  // the count of verified quizzes changes as the content is verified: read it from the app, never hard-code it
  const ver = await page.evaluate(() => __qz.QUIZ.filter(q => q.v === 0 && !q.dup).map(q => q.n));
  expect(ver.length).toBeGreaterThan(0);
  const expected = Math.min(15, ver.length);
  const row = page.locator('#todo [data-m="sim"]');
  await expect(row).toBeEnabled();
  await toQuiz(page);
  await expect(page.locator("#allenaSub")).toContainText("+2 giusta");
  const sim = page.locator("#sims button");
  await expect(sim).toHaveCount(1);
  await expect(sim).toBeEnabled();
  await expect(page.locator("#simNote")).toContainText("15 quiz in 30′");
  if (ver.length < 15) await expect(page.locator("#sims")).toContainText(`${ver.length} domande verificate disponibili su 15`);
  else await expect(page.locator("#sims")).not.toContainText("verificate disponibili su 15");
  await sim.click();
  await expect(page.locator("#quiz")).toBeVisible();
  await expect(page.locator("#qright .timer")).toContainText("30:00");
  const run = await page.evaluate(() => __qz.R.list.map(q => ({ n: q.n, v: q.v })));
  expect(run).toHaveLength(expected);
  expect(new Set(run.map(q => q.n)).size).toBe(expected);
  for (const q of run) { expect(q.v).toBe(0); expect(ver).toContain(q.n); }
  // no console errors while opening Oggi, Quiz and starting the run
  expect(errors).toEqual([]);
});

test("Fisica 2: an unverified quiz shows the warning tag in a normal run", async ({ page }) => {
  const errors = await openFisica2(page);
  const found = await page.evaluate(() => {
    const q = __qz.QUIZ.find(x => x.v === 1 || x.v === 2);
    if (!q) return null;
    __qz.start([q], { label: "Quiz a caso" });
    return q.v;
  });
  test.skip(found === null, "no unverified Fisica 2 quiz left in the content");
  await expect(page.locator("#qmeta .tag.warn")).toContainText(found === 1 ? "risposta da verificare" : "risposta non verificata");
  expect(errors).toEqual([]);
});

test("Fisica 2 simulation: 30′ countdown, delivered at 0, points out of 30 and lost topics", async ({ page }) => {
  await page.clock.install();
  const errors = await openFisica2(page);
  // Fisica 2 has no quizzes yet: run the simulation on three test quizzes (the pick itself is unit-tested)
  await page.evaluate(() => {
    const mk = (n, t) => ({ n, t, q: "Domanda di prova " + n, o: { A: "uno", B: "due", C: "tre" }, a: "A", v: 0, c: "", e: "", dup: null, sim: 0, x: {}, mp: "" });
    __qz.start([mk(9001, "F3"), mk(9002, "F6"), mk(9003, "F6")], { label: "Simulazione d'esame", sim: 1, seconds: __qz.SUBJECT.exam.minutes * 60, exam: __qz.SUBJECT.exam });
  });
  await expect(page.locator("#qright .timer")).toContainText("30:00");
  // right, then wrong changed and changed again (editable until delivery), third left blank
  await page.locator('#qchoices [data-k="A"]').click();
  await expect(page.locator("#qafter")).toBeEmpty();
  await page.locator("#next").click();
  await page.locator('#qchoices [data-k="A"]').click();
  await page.locator('#qchoices [data-k="B"]').click();
  await expect(page.locator('#qchoices [data-k="B"]')).toHaveClass(/sel/);
  await page.clock.runFor(30 * 60 * 1000 + 2000);
  await expect(page.locator("#results")).toBeVisible();
  // 2 − 0.67 = 1.33 points, not passed; lost: F6 (2.67 + 2)
  await expect(page.locator("#rscore")).toContainText("1,33");
  await expect(page.locator("#rsub")).toContainText("Non superato");
  await expect(page.locator("#rsub")).toContainText("1,33 punti su 30");
  await expect(page.locator("#rsub")).toContainText("Magnetostatica");
  await expect(page.locator("#rsub")).not.toContainText("33 domande");
  expect(await page.evaluate(() => __qz.sessions().slice(-1)[0].pts)).toBe(1.33);
  expect(errors).toEqual([]);
});

/* ---------- Fisica 2 shows no Reti leftovers (Task 2.5) ---------- */

test("Fisica 2: export file is named after the subject", async ({ page }) => {
  const errors = await openFisica2(page, { stub: { noRuntime: true } });
  const [dl] = await Promise.all([page.waitForEvent("download"), page.locator("#exportBtn").click()]);
  expect(dl.suggestedFilename()).toMatch(/^quiz-fisica2-progressi-\d{4}-\d{2}-\d{2}\.json$/);
  expect(errors).toEqual([]);
});

test("Fisica 2: a non-simulation run uses the subject's scoring", async ({ page }) => {
  const errors = await openFisica2(page);
  // answers are recorded per quiz, so the test quizzes are registered in BY first
  await page.evaluate(() => { const qs = [1, 2, 3].map(n => ({ n: 9000 + n, t: "F3", q: "Domanda di prova " + n, o: { A: "uno", B: "due" }, a: "A", v: 0, c: "", e: "", dup: null, sim: 0, x: {}, mp: "" })); qs.forEach(q => { __qz.BY[q.n] = q; }); __qz.start(qs, { label: "Quiz a caso" }); });
  await page.locator('#qchoices [data-k="B"]').click();
  await expect(page.locator("#qafter .verdict")).toContainText("Sbagliato · −0,67");
  await page.locator("#next").click();
  await page.locator('#qchoices [data-k="A"]').click();
  await expect(page.locator("#qafter .verdict")).toContainText("Giusto · +2");
  await page.locator("#next").click();
  await page.locator('#qchoices [data-k="A"]').click();
  await page.locator("#next").click();
  await expect(page.locator("#results")).toBeVisible();
  // 2 + 2 − 0.67 = 3.33 on 3 questions → 16.65 on 15
  await expect(page.locator("#rscore")).toContainText("3,33");
  await expect(page.locator("#rsub")).toContainText("Riportato su 15 domande: circa 16,7 punti su 30");
  await expect(page.locator("#rsub")).not.toContainText("33 domande");
  await expect(page.locator("#rsub")).not.toContainText("110");
  expect(errors).toEqual([]);
});

test("Fisica 2: no Reti text, no scenes, on Oggi, Quiz, Corso and Impostazioni", async ({ page }) => {
  const errors = await openFisica2(page);
  const visible = () => page.locator("body").innerText();
  expect(await visible()).not.toMatch(/Reti|SIM1|SIM2/);
  await toQuiz(page);
  await expect(page.getByRole("heading", { name: "Scene animate" })).toBeHidden();
  await expect(page.locator("#scList")).toBeHidden();
  expect(await visible()).not.toMatch(/Reti|SIM1|SIM2/);
  await page.locator("#coOpen").click();
  await expect(page.locator("#corso")).toBeVisible();
  expect(await visible()).not.toMatch(/Reti/);
  await page.locator("#tabHome").click();
  await expect(page.locator("#home")).toBeVisible();
  await expect(page.locator("#optSim")).toBeHidden();
  expect(await visible()).not.toMatch(/Reti/);
  expect(errors).toEqual([]);
});

test("Fisica 2: the page title names the subject", async ({ page }) => {
  const errors = await openFisica2(page);
  expect(await page.evaluate(() => document.title)).toBe("Quizzario Fisica 2");
  expect(errors).toEqual([]);
});
