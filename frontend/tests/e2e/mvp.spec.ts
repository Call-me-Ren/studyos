import { expect, test } from "@playwright/test";

test.describe("StudyOS R2 MVP", () => {
  test("completes onboarding, placement test, pomodoro log, dashboard, i18n/theme, and mocked GitHub sync", async ({
    page,
    isMobile,
  }) => {
    await page.route("https://api.github.com/**", async (route) => {
      const url = route.request().url();
      const method = route.request().method();
      if (url.endsWith("/git/ref/heads/main") && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ object: { sha: "commit-remote-1" } }),
        });
        return;
      }
      if (url.endsWith("/git/commits/commit-remote-1") && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            tree: { sha: "tree-remote-1" },
            committer: { date: "2026-12-08T00:00:00Z" },
          }),
        });
        return;
      }
      if (url.includes("/git/trees/tree-remote-1") && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ tree: [] }),
        });
        return;
      }
      if (method === "POST") {
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({ sha: "new-sha-1" }),
        });
        return;
      }
      if (method === "PATCH") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ object: { sha: "new-sha-1" } }),
        });
        return;
      }
      await route.fulfill({ status: 404, body: "{}" });
    });

    await page.goto("./");

    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
    await page.getByTestId("onboarding-start").click();
    await expect(page.getByTestId("onboarding-modal")).toBeHidden();

    await expect(page.getByTestId("today-budget-pill")).toContainText("0 / 90");
    await page.getByTestId("pomodoro-save").click();
    await expect(page.getByTestId("today-budget-pill")).toContainText("25 / 90");
    await expect(page.getByTestId("today-sessions-list")).toBeVisible();

    const navPrefix = isMobile ? "mobile-nav" : "nav";
    await page.getByTestId(`${navPrefix}-placement`).click();
    await page.getByTestId("question-ielts-q1-opt-2").click();
    await page.getByTestId("question-ielts-q2-opt-2").click();
    await page.getByTestId("placement-submit").click();
    await expect(page.getByTestId("placement-result")).toBeVisible();

    await page.getByTestId(`${navPrefix}-dashboard`).click();
    await expect(page.getByTestId("dashboard-streak")).toContainText("1 ngày");
    await expect(page.getByTestId("dashboard-hours")).toContainText("0.4");

    await page.getByTestId("locale-toggle").click();
    await expect(page.getByTestId("dashboard-streak")).toContainText("1 days");
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    await page.getByTestId(`${navPrefix}-settings`).click();
    await page.getByTestId("sync-token-input").fill("github_pat_mock_12345");
    await page.getByTestId("sync-now-btn").click();
    await expect(page.getByTestId("sync-status-msg")).toContainText("Synced cleanly");

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
