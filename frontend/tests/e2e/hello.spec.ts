import { expect, test } from "@playwright/test";

test.describe("StudyOS Hello R0", () => {
  test("renders bilingual UI and toggles language and theme", async ({ page }) => {
    await page.goto("./");

    await expect(page.getByTestId("hero-title")).toContainText("Học có lộ trình");

    await page.getByTestId("locale-toggle").click();
    await expect(page.getByTestId("hero-title")).toContainText("Structured learning");

    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
