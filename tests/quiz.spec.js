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
  }
  expect(errors).toEqual([]);
});

/* ---------- exam simulation per subject (Task 2.4) ---------- */
// Open the site as Reti (config default), then switch the saved subject to Fisica 2 and reload.
async function openFisica2(page) {
  const errors = await openSite(page);
  await page.evaluate(() => localStorage.setItem("quizApp.subject", "fisica2"));
  await page.reload();
  await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
  return errors;
}

test("Fisica 2 with no verified quiz: the simulation never starts empty, other modes do not crash", async ({ page }) => {
  const errors = await openFisica2(page);
  // Oggi: the simulation row says why it is off
  const row = page.locator('#todo [data-m="sim"]');
  await expect(row).toBeDisabled();
  await expect(row).toContainText("Nessuna domanda verificata disponibile");
  await toQuiz(page);
  await expect(page.locator("#allenaSub")).toContainText("+2 giusta");
  const sim = page.locator("#sims button");
  await expect(sim).toHaveCount(1);
  await expect(sim).toBeDisabled();
  await expect(page.locator("#simNote")).toContainText("15 quiz in 30′");
  await expect(page.locator("#sims")).toContainText("Nessuna domanda verificata disponibile");
  // call every handler directly (the buttons are disabled): no run starts, nothing throws
  await page.evaluate(() => document.querySelectorAll("#sims button, #modes .mode").forEach(b => b.onclick && b.onclick(new MouseEvent("click"))));
  await expect(page.locator("#allena")).toBeVisible();
  await expect(page.locator("#quiz")).toBeHidden();
  expect(await page.evaluate(() => __qz.R)).toBeNull();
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
