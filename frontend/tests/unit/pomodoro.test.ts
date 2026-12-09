import { describe, expect, it } from "vitest";
import {
  computeRemainingSeconds,
  createInitialPomodoroState,
  formatClockSeconds,
  pausePomodoro,
  resetPomodoro,
  startPomodoro,
} from "@/lib/pomodoro";

describe("pomodoro wall-clock timer engine", () => {
  it("tracks remaining time across tab switches/reloads via targetEndMs", () => {
    const t0 = 1_700_000_000_000;
    const init = createInitialPomodoroState(25, "ielts");
    expect(computeRemainingSeconds(init, t0)).toBe(1500);

    const started = startPomodoro(init, t0);
    expect(started.running).toBe(true);
    expect(started.targetEndMs).toBe(t0 + 1_500_000);

    // 90 seconds pass while user is browsing Flashcards or Practice tab
    expect(computeRemainingSeconds(started, t0 + 90_000)).toBe(1410);
    expect(formatClockSeconds(1410)).toBe("23:30");

    const paused = pausePomodoro(started, t0 + 90_000);
    expect(paused.running).toBe(false);
    expect(paused.pausedSecondsLeft).toBe(1410);
    expect(computeRemainingSeconds(paused, t0 + 200_000)).toBe(1410);

    const resumed = startPomodoro(paused, t0 + 200_000);
    expect(computeRemainingSeconds(resumed, t0 + 210_000)).toBe(1400);
  });

  it("resets cleanly between focus and break modes", () => {
    const init = createInitialPomodoroState(25, "python");
    const breakState = resetPomodoro(init, "break", 5 * 60);
    expect(breakState.mode).toBe("break");
    expect(breakState.running).toBe(false);
    expect(computeRemainingSeconds(breakState)).toBe(300);
  });
});
