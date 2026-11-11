// Shared helpers for the Playwright suite.
const { expect } = require("@playwright/test");

// Block Google Fonts (no network in tests, and keeps console clean).
async function blockFonts(page) {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.fulfill({ status: 200, contentType: "text/css", body: "" }));
}

// Collect console errors and uncaught exceptions, including those from the Mappa iframe.
function collectErrors(page) {
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror: " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console: " + m.text()); });
  return errors;
}

// Open the site with an optional stub config and optional initial local state S.
async function openSite(page, { state, stub, colorScheme } = {}) {
  await blockFonts(page);
  if (colorScheme) await page.emulateMedia({ colorScheme });
  if (state || stub) {
    await page.addInitScript(([state, stub]) => {
      try {
        if (!sessionStorage.getItem("__seeded")) {
          if (state) localStorage.setItem("quizReti.v1", JSON.stringify(state));
          if (stub) localStorage.setItem("claudeStub:config", JSON.stringify(stub));
          sessionStorage.setItem("__seeded", "1");
        }
      } catch (e) {}
    }, [state || null, stub || null]);
  }
  const errors = collectErrors(page);
  await page.goto("/");
  await expect(page.locator("#home")).toBeVisible();
  return errors;
}

// Go to the "Quiz" tab (training modes, topics, simulations), from Oggi or Corso.
async function toQuiz(page) {
  if (await page.locator("#allena").isHidden()) await page.locator("#tabQuiz").click();
  await expect(page.locator("#allena")).toBeVisible();
}

// Wait until the map iframe has said "ready".
async function openMap(page, id) {
  await page.evaluate(id => __qz.openMappa(id || null), id);
  await page.waitForFunction(() => __qz.mapReady === true);
  return page.frameLocator("#mappa iframe");
}

module.exports = { toQuiz, blockFonts, collectErrors, openSite, openMap };
