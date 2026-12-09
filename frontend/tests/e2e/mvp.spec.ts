import { expect, test, type Page } from "@playwright/test";

async function openTab(
  page: Page,
  isMobile: boolean,
  tab:
    | "today"
    | "roadmap"
    | "flashcards"
    | "notes"
    | "practice"
    | "tutor"
    | "dashboard"
    | "placement"
    | "settings",
) {
  if (!isMobile) {
    await page.getByTestId(`nav-${tab}`).click();
    return;
  }
  if (tab === "today" || tab === "roadmap" || tab === "flashcards" || tab === "notes") {
    await page.getByTestId(`mobile-nav-${tab}`).click();
    return;
  }
  await page.getByTestId("mobile-nav-more").click();
  await page.getByTestId(`mobile-nav-${tab}`).click();
}

test.describe("StudyOS R2+R3 E2E", () => {
  test("completes onboarding, pomodoro, flashcards FSRS, markdown notes, placement, dashboard, and mocked GitHub sync", async ({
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

    await page.route("https://generativelanguage.googleapis.com/**", async (route) => {
      const postData = route.request().postData() ?? "";
      let outputText = "Try structuring your loop with a dictionary accumulator.";
      if (postData.includes("overallBand") && postData.includes("taskResponse")) {
        outputText = JSON.stringify({
          overallBand: 6.5,
          taskResponse: 6.5,
          coherenceCohesion: 6.5,
          lexicalResource: 6.0,
          grammaticalRange: 6.5,
          strengths: ["Clear overview sentence"],
          improvements: ["Expand data comparisons"],
          upgradedSentence: "Whereas car commutes declined steadily, rail usage rose.",
        });
      } else if (postData.includes("fluencyCoherence")) {
        outputText = JSON.stringify({
          overallBand: 6.5,
          fluencyCoherence: 6.5,
          lexicalResource: 6.5,
          grammaticalRange: 6.0,
          pronunciation: 6.5,
          strengths: ["Smooth pacing"],
          improvements: ["Add idiomatic time markers"],
          sampleUpgrade: "I usually allocate forty minutes after dinner.",
        });
      } else if (postData.includes("Create 4 flashcards")) {
        outputText = JSON.stringify([
          {
            front: "dict.get(k, default)",
            back: "Safe dictionary lookup",
            example: "d.get('x', 0)",
            tags: ["python"],
          },
        ]);
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          id: "int-mock-1",
          status: "completed",
          steps: [{ type: "model_output", content: [{ type: "text", text: outputText }] }],
          outputs: [{ type: "text", text: outputText }],
        }),
      });
    });

    await page.goto("./");

    // 1. Onboarding
    await expect(page.getByTestId("onboarding-modal")).toBeVisible();
    await page.getByTestId("onboarding-start").click();
    await expect(page.getByTestId("onboarding-modal")).toBeHidden();

    // 2. Pomodoro stays running across tab switches + Log
    await page.getByTestId("pomodoro-toggle").click();
    await expect(page.getByTestId("pomodoro-clock")).not.toHaveText("25:00", { timeout: 3000 });
    await openTab(page, isMobile, "flashcards");
    await expect(page.getByTestId("topbar-pomodoro-pill")).toBeVisible();
    await page.getByTestId("topbar-pomodoro-pill").click();
    await expect(page.getByTestId("pomodoro-clock")).not.toHaveText("25:00");
    await page.getByTestId("pomodoro-save").click();
    await expect(page.getByTestId("today-budget-pill")).toContainText("25 / 90");

    // 3. Roadmap: toggle done <-> pending directly + launch Week 1 IELTS lesson inside StudyOS
    await openTab(page, isMobile, "roadmap");
    await page.getByTestId("milestone-status-ielts-w1-t1-done").click();
    await expect(page.getByTestId("milestone-status-ielts-w1-t1-done")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId("milestone-status-ielts-w1-t1-pending").click();
    await expect(page.getByTestId("milestone-status-ielts-w1-t1-pending")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    await page.getByTestId("roadmap-launch-ielts-w1-t1").click();
    await expect(page.getByTestId("practice-view")).toBeVisible();
    await expect(page.getByTestId("practice-view")).toContainText("IPA");

    // 4. Flashcards FSRS Review
    await openTab(page, isMobile, "flashcards");
    await expect(page.getByTestId("flashcard-stage")).toBeVisible();
    const firstFront = await page.getByTestId("flashcard-front").textContent();
    await page.getByTestId("flashcard-reveal").click();
    await page.getByTestId("fsrs-rate-good").click();
    await expect(page.getByTestId("flashcard-front")).not.toHaveText(firstFront ?? "");

    // 4. Knowledge Vault Note
    await openTab(page, isMobile, "notes");
    await page.getByTestId("note-title-input").fill("Python Dict Tips");
    await page.getByTestId("note-body-input").fill("- Use dict.get(k, default)");
    await page.getByTestId("save-note-btn").click();
    await expect(page.getByTestId("notes-list")).toContainText("Python Dict Tips");

    // 4.5 Practice Hub (Python + IELTS)
    await openTab(page, isMobile, "practice");
    await expect(page.getByTestId("practice-view")).toBeVisible();
    await page.getByTestId("practice-mode-python").click();
    await page.getByTestId("python-save-btn").click();
    await expect(page.getByTestId("python-saved-badge")).toBeVisible();
    await page.getByTestId("practice-mode-ielts").click();
    await page.getByTestId("exercise-item-ielts-reading-urban-microclimates").click();
    await page.getByTestId("mcq-rq1-opt-1").click();
    await page.getByTestId("ielts-grade-btn").click();
    await expect(page.getByTestId("ielts-score-badge")).toContainText("1 / 4");
    await page.getByTestId("exercise-item-ielts-writing-task1-commute").click();
    await page.getByTestId("ielts-writing-editor").fill("The table compares urban transport modes.");
    await expect(page.getByTestId("writing-word-count")).toContainText("6");
    await page.getByTestId("ielts-save-writing-btn").click();
    await expect(page.getByTestId("practice-history")).toContainText("ielts-writing-task1-commute");

    // 5. Placement Test + Full IELTS Mock Exam
    await openTab(page, isMobile, "placement");
    await page.getByTestId("question-ielts-q1-opt-2").click();
    await page.getByTestId("question-ielts-q2-opt-2").click();
    await page.getByTestId("placement-submit").click();
    await expect(page.getByTestId("placement-result")).toBeVisible();
    await page.getByTestId("mode-mock-exam").click();
    await page.getByTestId("mock-q-lq1-opt-0").click();
    await page.getByTestId("mock-q-rq1-opt-1").click();
    await page.getByTestId("mock-writing-input").fill("Sample IELTS essay paragraph for mock scoring.");
    await page.getByTestId("submit-mock-exam-btn").click();
    await expect(page.getByTestId("mock-exam-result")).toContainText("Band");

    // 6. Dashboard + VI/EN + Dark Mode
    await openTab(page, isMobile, "dashboard");
    await expect(page.getByTestId("dashboard-streak")).toContainText("1 ngày");
    await page.getByTestId("locale-toggle").click();
    await expect(page.getByTestId("dashboard-streak")).toContainText("1 days");
    await page.getByTestId("theme-toggle").click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // 7. Settings, Gemini Key, Schedule (.ics/GCal) & Mocked GitHub Sync
    await openTab(page, isMobile, "settings");
    await page.getByTestId("gemini-key-input").fill("AIzaSyMockKeyForE2E");
    await page.getByTestId("save-gemini-btn").click();
    await expect(page.getByTestId("gcal-link-btn")).toHaveAttribute(
      "href",
      /calendar\.google\.com\/calendar\/render/,
    );
    await expect(page.getByTestId("download-ics-btn")).toBeVisible();
    await page.getByTestId("sync-token-input").fill("github_pat_mock_12345");
    await page.getByTestId("sync-now-btn").click();
    await expect(page.getByTestId("sync-status-msg")).toContainText("Synced cleanly");

    // 8. Practice AI Writing + Tutor Chat (with mocked Gemini API)
    await openTab(page, isMobile, "practice");
    await page.getByTestId("practice-mode-ielts").click();
    await page.getByTestId("exercise-item-ielts-writing-task1-commute").click();
    await page.getByTestId("ielts-writing-editor").fill("Private car commutes dropped while metro usage grew steadily.");
    await page.getByTestId("ielts-ai-grade-btn").click();
    await expect(page.getByTestId("ielts-ai-scorecard")).toContainText("Band 6.5");

    await openTab(page, isMobile, "tutor");
    await page.getByTestId("tutor-input").fill("How do I avoid KeyError?");
    await page.getByTestId("tutor-send-btn").click();
    await expect(page.getByTestId("tutor-messages")).toContainText("dictionary accumulator");

    // 9. R7 Accessibility & Keyboard Shortcuts Check
    await page.getByTestId("shortcuts-open-btn").click();
    await expect(page.getByTestId("shortcuts-modal")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByTestId("shortcuts-modal")).toBeHidden();
    await expect(page.locator("main#main-content")).toBeVisible();
    await expect(page.locator("h1")).toHaveCount(1);

    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth,
    );
    expect(hasHorizontalOverflow).toBe(false);
  });
});
