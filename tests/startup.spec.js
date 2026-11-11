// Startup: no console errors on phone and PC (projects), light and dark theme.
const { test, expect } = require("@playwright/test");
const { openSite } = require("./helpers");

for (const theme of ["light", "dark"]) {
  test(`avvio senza errori, tema ${theme}`, async ({ page }) => {
    const errors = await openSite(page, { colorScheme: theme, state: { theme } });
    await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
    await expect(page.locator("#stats .stat")).toHaveCount(3);
    await expect(page.locator("#scList .sccard")).toHaveCount(27);
    await page.waitForTimeout(300); // let the stub sync settle
    await expect(page.locator("#syncNote")).toContainText("sincronizzati");
    // no horizontal scroll on the home page
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow).toBeLessThanOrEqual(0);
    expect(errors).toEqual([]);
  });
}

test("avvio fuori da claude.ai (nessun runtime)", async ({ page }) => {
  const errors = await openSite(page, { stub: { noRuntime: true } });
  await expect(page.locator("#syncNote")).toContainText("solo su questo dispositivo");
  expect(errors).toEqual([]);
});
