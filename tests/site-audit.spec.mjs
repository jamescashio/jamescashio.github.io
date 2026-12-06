import { fileURLToPath } from "node:url";
import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  const response = await page.goto(baseURL, { waitUntil: "load" });
  expect(response?.ok(), "the page loads successfully").toBe(true);
});

test("fits the viewport, exposes keyboard focus, and meets accessibility rules", async ({ page, viewport }) => {
  const sizes = await page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    content: document.documentElement.scrollWidth,
  }));
  expect.soft(sizes.viewport, "the document uses the device width").toBeLessThanOrEqual(viewport.width);
  expect.soft(sizes.content, "the page fits within the viewport").toBeLessThanOrEqual(sizes.viewport);

  await page.keyboard.press("Tab");
  await expect.soft(page.locator(":focus-visible").first(), "keyboard focus is visible").toBeVisible();
  const { violations } = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();
  const issues = violations.map(({ id, impact, nodes }) => ({
    id,
    impact,
    targets: nodes.map(({ target }) => target),
  }));
  expect(issues, "automated WCAG accessibility findings").toEqual([]);
});

test("matches the reviewed visual baseline", async ({ page }) => {
  await expect(page).toHaveScreenshot("page.png", {
    animations: "disabled",
    stylePath: fileURLToPath(new URL("./site-audit-screenshot.css", import.meta.url)),
    timeout: 25_000,
  });
});
