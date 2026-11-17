// Screenshots of the main screens, for design review (step D5/E1). Run with SHOTS=1.
const { test } = require("@playwright/test");
const { openSite, toQuiz } = require("./helpers");
const DIR = process.env.SHOTS_DIR || "test-results/shots";
test.skip(!process.env.SHOTS, "only with SHOTS=1");

for (const scheme of ["light", "dark"]) {
  test(`shots ${scheme}`, async ({ page }, info) => {
    const tag = `${info.project.name}-${scheme}`;
    const shot = name => page.screenshot({ path: `${DIR}/${tag}-${name}.png`, fullPage: true });
    await openSite(page, { colorScheme: scheme });
    await shot("1-oggi");
    await page.locator("#coOpen").click();
    await shot("2-corso");
    await page.locator('[data-co="c06"]').click();
    await shot("3-capitolo");
    await toQuiz(page);
    await shot("4-quiz-tab");
    await page.locator("#topics button").first().click();
    await page.locator("#quiz").waitFor();
    await shot("5-quiz");
    await page.locator("#quiz .opt, #quiz [data-k]").first().click();
    await shot("6-quiz-dopo");
  });
}

// Subject start screen and switcher sheet (Task 2.2).
for (const scheme of ["light", "dark"]) {
  test(`shots subject ${scheme}`, async ({ page }, info) => {
    const tag = `${info.project.name}-${scheme}`;
    await page.emulateMedia({ colorScheme: scheme });
    await page.addInitScript(() => { try { if (!sessionStorage.getItem("__s")) { localStorage.removeItem("quizApp.subject"); sessionStorage.setItem("__s", "1"); } } catch (e) {} });
    await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.goto("/");
    await page.locator("#subjStart").waitFor();
    await page.screenshot({ path: `${DIR}/${tag}-0-materia-scelta.png` });
    await page.locator("#subjStart").getByRole("button", { name: "Reti" }).click();
    await page.locator("#subjBtn").click();
    await page.locator("#subjSheet").waitFor();
    await page.screenshot({ path: `${DIR}/${tag}-0-materia-cambio.png` });
  });
}

// Fisica 2 exam simulation (Task 2.4): the entry with no verified quiz, then the results on three test quizzes.
test("shots fisica2 exam", async ({ page }, info) => {
  const tag = `${info.project.name}-fisica2`;
  await openSite(page);
  await page.evaluate(() => localStorage.setItem("quizApp.subject", "fisica2"));
  await page.reload();
  await page.locator("#home").waitFor();
  await page.screenshot({ path: `${DIR}/${tag}-1-oggi.png`, fullPage: true });
  await toQuiz(page);
  await page.locator("#simH").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${DIR}/${tag}-2-simulazione.png` });
  await page.evaluate(() => {
    const mk = (n, t, a) => ({ n, t, q: "Domanda di prova " + n, o: { A: "uno", B: "due", C: "tre" }, a, v: 0, c: "", e: "", dup: null, sim: 0, x: {}, mp: "" });
    const list = [mk(9001, "F3", "A"), mk(9002, "F6", "A"), mk(9003, "F6", "B"), mk(9004, "F7", "C")];
    __qz.start(list, { label: "Simulazione d'esame", sim: 1, seconds: 1800, exam: __qz.SUBJECT.exam });
    ["A", "B", "B"].forEach((k, i) => { __qz.answer(k); if (i < 2) document.getElementById("next").click(); });
  });
  await page.screenshot({ path: `${DIR}/${tag}-3-in-corso.png` });
  await page.evaluate(() => { document.getElementById("quit").click(); document.getElementById("quitSubmit").click(); });
  await page.locator("#results").waitFor();
  await page.screenshot({ path: `${DIR}/${tag}-4-risultati.png`, fullPage: true });
});
