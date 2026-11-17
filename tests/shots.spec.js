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
