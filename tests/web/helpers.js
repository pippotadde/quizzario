// Helpers of the web app suite (playwright.web.config.js): sign-up with the test invite, sign-in.
// Every test registers at most 2 users: REGISTER_IP_LIMITER allows 60 per minute, and the whole
// suite (phone and pc) must stay under 50 registrations.
const { expect } = require("@playwright/test");
const { collectErrors } = require("../helpers");

const INVITE = "e2e-invite-code-0123456789";
const SYNCED = "Progressi sincronizzati su tutti i tuoi dispositivi.";
const CODE_RE = /^QR-[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/;

// The app is running: #home is in the static page under the sign-in screen, so wait for the test hook too.
async function appReady(page) {
  await page.waitForFunction(() => !!window.__qz);
  await expect(page.locator("#home")).toBeVisible();
}

// Registers a new account through the invite link; resolves with its personal code, on the app home.
async function register(page) {
  // A fresh load even if the page already shows the app (a hash-only change would not reload it).
  await page.goto("about:blank");
  await page.goto("/#invito=" + INVITE);
  await page.locator("#gateReg").click();
  const code = (await page.locator("#gateNew").textContent()).trim();
  expect(code).toMatch(CODE_RE);
  await page.getByRole("button", { name: "Ho salvato il codice, continua" }).click();
  await appReady(page);
  return code;
}

// Signs in with a personal code on the sign-in screen, up to the app home.
async function login(page, code) {
  if (!page.url().startsWith("http")) await page.goto("/");
  await expect(page.locator("#gate")).toBeVisible();
  await page.locator("#gateCode").fill(code);
  await page.locator("#gateIn").click();
  await appReady(page);
}

// Answers the first quiz of the subject right and waits until the server has it; resolves with its number.
async function answerOne(page) {
  const put = page.waitForResponse(r => r.url().includes("/api/progress/") && r.request().method() === "PUT" && r.ok());
  const n = await page.evaluate(() => { const q = __qz.QUIZ[0]; __qz.start([q], { label: "t" }); __qz.answer(q.a); return q.n; });
  await put;
  await expect(page.locator("#syncNote")).toHaveText(SYNCED);
  return n;
}

module.exports = { INVITE, CODE_RE, appReady, register, login, collectErrors, answerOne };
