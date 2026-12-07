// Accessibility (axe, WCAG 2.0 A/AA and 2.1 AA) of the web app on phone and PC, light and dark theme:
// sign-in screen, Reti and Fisica 2 homes, a chapter with formulas, a quiz with its explanation open,
// an exercise with its hint open, the Account panel with the deletion box open, and the legal pages.
// Serious and critical violations fail the test; moderate and minor ones are only reported as
// annotations. The Mappa iframe is left out: it is a Reti file, its findings go to BUGS.md.
// One registration per project (see the REGISTER_IP_LIMITER note in helpers.js).
const { test, expect } = require("@playwright/test");
const { AxeBuilder } = require("@axe-core/playwright");
const { appReady, register } = require("./helpers");

const TAGS = ["wcag2a", "wcag2aa", "wcag21aa"];
const FAIL = ["serious", "critical"];
// Known and waiting for Filippo's decision, because the fix changes the claude.ai build too (BUGS.md
// B16): on the phone, display formulas wider than the screen scroll sideways but cannot get the focus.
const KNOWN = [{ rule: "scrollable-region-focusable", target: /^\.co-f:nth-child\(\d+\) > \.tml-display\[display="block"\]$/ }];
const known = (v, n) => KNOWN.some(k => k.rule === v.id && k.target.test(n.target.join(" ")));

async function scan(page, where, found) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).exclude("#mappa iframe").analyze();
  for (const v of violations) {
    const line = nodes => `${where}: ${v.id} (${v.impact}) ${v.help} -> ${nodes.map(n => n.target.join(" ")).join(", ")}`;
    const kept = v.nodes.filter(n => known(v, n)), rest = v.nodes.filter(n => !known(v, n));
    if (kept.length) test.info().annotations.push({ type: "a11y known", description: line(kept) });
    if (!rest.length) continue;
    if (FAIL.includes(v.impact)) found.push(line(rest));
    else test.info().annotations.push({ type: "a11y " + v.impact, description: line(rest) });
  }
}

// The app theme (prefs.theme) as the «Tema» button sets it, on top of the matching system scheme.
async function setTheme(page, theme) {
  await page.evaluate(t => { __qz.setPref({ theme: t }); document.dispatchEvent(new Event("themesync")); }, theme);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

async function openSubject(page, subject, theme) {
  await page.evaluate(s => localStorage.setItem("quizApp.subject", s), subject);
  await page.reload();
  await appReady(page);
  await setTheme(page, theme);
}

test("no serious or critical axe violations, light and dark theme", async ({ page }) => {
  test.setTimeout(300000);
  const found = [];
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });
    await page.goto("/");
    await expect(page.locator("#gate")).toBeVisible();
    await scan(page, `${theme} sign-in`, found);
    for (const path of ["/privacy", "/termini", "/crediti"]) {
      await page.goto(path);
      await expect(page.locator("h1")).toBeVisible();
      await scan(page, `${theme} ${path}`, found);
    }
  }
  await register(page);
  for (const theme of ["light", "dark"]) {
    await page.emulateMedia({ colorScheme: theme });

    await openSubject(page, "reti", theme);
    await expect(page.locator("#subjBtn")).toContainText("Reti");
    await scan(page, `${theme} Reti home`, found);

    // Account panel (on Oggi) with the deletion box open
    await page.getByRole("button", { name: "Cancella account" }).click();
    await expect(page.locator("#delWord")).toBeVisible();
    await scan(page, `${theme} Account, deletion box open`, found);

    await openSubject(page, "fisica2", theme);
    await expect(page.locator("#subjBtn")).toContainText("Fisica 2");
    await scan(page, `${theme} Fisica 2 home`, found);

    const chapter = await page.evaluate(() => Object.values(__qz.CO_BY).find(c => JSON.stringify(c.body).includes("<math")).id);
    await page.evaluate(id => __qz.openCorso(id), chapter);
    await expect(page.locator("#coBody .co-ch math").first()).toBeVisible();
    await scan(page, `${theme} chapter with formulas`, found);

    // a wrong answer, then «Mostra la spiegazione»
    await page.evaluate(() => { const q = __qz.QUIZ[0]; __qz.start([q], { label: "a11y" }); __qz.answer(Object.keys(q.o).find(k => k !== q.a)); });
    await page.locator("#qafter [data-sol]").click();
    await expect(page.locator("#qafter .sols")).toBeVisible();
    await scan(page, `${theme} quiz, explanation open`, found);

    const ex = await page.evaluate(() => __qz.EXERCISES.find(e => e.hint).id);
    await page.evaluate(id => __qz.openEsercizi(id), ex);
    await page.locator("#exBody .ex-help [data-h=hint]").click();
    await expect(page.locator("#exBody .ex-hint")).toBeVisible();
    await scan(page, `${theme} exercise, hint open`, found);
  }
  expect(found).toEqual([]);
});
