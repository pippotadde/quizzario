// G5.6: final check of every Fisica 2 screen, phone and PC, light/dark, "Lettura facilitata".
// Same measures as step E1 (tests/audit-lib.js) on: Oggi, Corso, every chapter f01–f06, a checkpoint,
// Quiz tab, quiz before/after the answer, report sheet, results, a simulation, one figure per chapter;
// G6 (Task 9): the exercises list and one exercise per deck with every help open.
// Screenshots go to test-results/e1f2/ with SHOTS=1 (for visual review).
const { test, expect } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");
const { check: check0 } = require("./audit-lib");
const check = (page, label, info, frame) => check0(page, label, info, frame, "test-results/e1f2");

const VARIANTS = [["light", false], ["dark", false], ["light", true], ["dark", true]];
const CHAPTERS = ["f01", "f02", "f03", "f04", "f05", "f06"];
// one exercise per deck, each with a figure and long formulas in the steps
const EXERCISES = ["1.2", "8.1", "10.15", "13.3"];

// Answer with the right key until the results screen shows up.
async function finish(page) {
  for (let i = 0; i < 80 && !(await page.locator("#results").isVisible()); i++) {
    const k = await page.evaluate(() => { const q = __qz.R.list[__qz.R.i]; return q && q.a; });
    if (k && await page.locator("#qafter").isHidden()) await page.evaluate(k => __qz.answer(k), k);
    if (await page.locator("#next").isVisible()) await page.locator("#next").click(); else break;
  }
}

for (const [scheme, easy] of VARIANTS) {
  test(`G5.6 Fisica 2 screens ${scheme}${easy ? " easy" : ""}`, async ({ page }, info) => {
    test.setTimeout(900000); // long chapters: full-page shots on the phone are slow
    const v = `${scheme}${easy ? "-easy" : ""}`, P = [];
    await page.addInitScript(() => { try { localStorage.setItem("quizApp.subject", "fisica2"); } catch (e) {} });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const errors = await openSite(page, { colorScheme: scheme });
    await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
    if (easy) {
      await page.locator("label:has(#optEasy)").click();
      await expect(page.locator("html")).toHaveAttribute("data-easy", "");
    }
    P.push(...await check(page, `${v}-01-oggi`, info));
    // no network levels in Fisica 2 (spec: Reti-only wording)
    await expect(page.locator("#levelsH")).toHaveText("Come vai, per argomento");
    expect(await page.locator("#levels").innerText()).not.toMatch(/\bL[1-7]\b|Generale/);
    await page.locator("#coOpen").click();
    P.push(...await check(page, `${v}-02-corso`, info));
    for (const c of CHAPTERS) {
      if (await page.locator(`[data-co="${c}"]`).isHidden()) await page.locator("#coOpen").click();
      await page.locator(`[data-co="${c}"]`).click();
      P.push(...await check(page, `${v}-03-${c}`, info));
      expect(await page.locator(".co-eb").innerText()).not.toMatch(/\bL[1-7]\b|Generale/i);
      await page.goBack();
    }
    // one figure per chapter, opened full screen
    const figs = await page.evaluate(ch => ch.map(c => Object.keys(__qz.FIGURES).find(id => id.startsWith(c))).filter(Boolean), CHAPTERS);
    for (const id of figs) {
      await page.evaluate(id => __qz.openFigure(id, 0), id);
      await expect(page.locator("#figura")).toBeVisible();
      P.push(...await check(page, `${v}-04-scena-${id}`, info));
      await page.evaluate(() => __qz.figClose());
    }
    // checkpoint
    if (await page.locator("#corso").isHidden()) await page.locator("#coOpen").click();
    await page.locator('[data-ck="kF03"]').click();
    await expect(page.locator("#quiz")).toBeVisible();
    P.push(...await check(page, `${v}-05-verifica`, info));
    await finish(page);
    if (await page.locator("#results").isVisible()) P.push(...await check(page, `${v}-06-verifica-risultati`, info));
    else P.push(`[${v}] checkpoint results not reached`);
    // Quiz tab, a topic run
    await page.goto("/");
    await toQuiz(page);
    P.push(...await check(page, `${v}-07-quiz-tab`, info));
    await page.locator("#topics button").nth(2).click();
    await page.locator("#quiz").waitFor();
    P.push(...await check(page, `${v}-08-quiz`, info));
    await page.locator("#rpOpen").click();
    await page.locator('[data-rk="err"]').click();
    P.push(...await check(page, `${v}-09-segnala`, info));
    await page.locator("#qrepNo").click();
    await page.locator("#qchoices button").first().click();
    P.push(...await check(page, `${v}-10-quiz-dopo`, info));
    await finish(page);
    if (await page.locator("#results").isVisible()) P.push(...await check(page, `${v}-11-risultati`, info));
    else P.push(`[${v}] results not reached`);
    // simulation (exam-like, with timer)
    await page.goto("/");
    await toQuiz(page);
    await page.locator("#sims button").first().click();
    await page.locator("#quiz").waitFor();
    P.push(...await check(page, `${v}-12-simulazione`, info));
    await page.locator("#qchoices button").first().click();
    P.push(...await check(page, `${v}-13-simulazione-dopo`, info));
    // exercises: the list, then one per deck with hint, whole solution, results and every «Perché?» open,
    // plus a wrong answer in the first numeric box (✗ feedback)
    await page.goto("/");
    await page.locator("#exOpen").click();
    await expect(page.locator("#esercizi")).toBeVisible();
    P.push(...await check(page, `${v}-14-esercizi`, info));
    for (const id of EXERCISES) {
      await page.evaluate(id => __qz.openEsercizi(id), id);
      await expect(page.locator("#exBody h1")).toContainText(`Problema ${id} ·`);
      await expect(page.locator("#exBody .ex-fig svg")).toHaveCount(1);
      await page.locator("#exBody .ex-help button", { hasText: "Indizio" }).click();
      await page.locator("#exBody .ex-help button", { hasText: "Mostra tutta la soluzione" }).click();
      for (const b of await page.locator("#exBody .ex-part button", { hasText: "Vedi il risultato" }).all()) await b.click();
      const part = page.locator("#exBody .ex-part:has(.ex-in)").first();
      if (await part.count()) {
        await part.locator(".ex-in").fill("1");
        await part.locator("[data-check]").click();
        await expect(part.locator(".ex-fb")).toContainText("Sbagliato");
      }
      await page.evaluate(() => document.querySelectorAll("#exBody details").forEach(d => { d.open = true; }));
      expect(await page.locator("#exBody details:not([open])").count()).toBe(0);
      P.push(...await check(page, `${v}-15-esercizio-${id}`, info));
    }
    const anim = await page.evaluate(() => document.getAnimations().filter(a => a.playState === "running" && a.effect?.getTiming().iterations === Infinity).map(a => a.animationName || a.constructor.name));
    if (anim.length) P.push(`[${v}] infinite animations with reduced motion: ${anim.join(",")}`);
    console.log(`\n### ${info.project.name} ${v}: ${P.length} problems\n` + P.join("\n"));
    if (!process.env.E1_REPORT) expect(P).toEqual([]);
    expect(errors).toEqual([]);
  });
}
