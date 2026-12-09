export type PomodoroMode = "focus" | "break";

export interface PomodoroState {
  mode: PomodoroMode;
  running: boolean;
  /** Remaining whole seconds when paused (or initial duration). */
  pausedSecondsLeft: number;
  /** Epoch milliseconds when the timer will hit 0 while running. */
  targetEndMs: number | null;
  selectedTrackId: string;
  selectedTaskId: string | null;
  pomoNote: string;
  wakeLockActive: boolean;
}

export const POMODORO_STORAGE_KEY = "studyos:pomodoro:v1";

export function createInitialPomodoroState(
  focusMinutes = 25,
  defaultTrackId = "ielts",
): PomodoroState {
  return {
    mode: "focus",
    running: false,
    pausedSecondsLeft: Math.max(60, Math.round(focusMinutes * 60)),
    targetEndMs: null,
    selectedTrackId: defaultTrackId,
    selectedTaskId: null,
    pomoNote: "",
    wakeLockActive: false,
  };
}

export function computeRemainingSeconds(state: PomodoroState, nowMs = Date.now()): number {
  if (!state.running || state.targetEndMs === null) {
    return Math.max(0, Math.round(state.pausedSecondsLeft));
  }
  return Math.max(0, Math.ceil((state.targetEndMs - nowMs) / 1000));
}

export function startPomodoro(state: PomodoroState, nowMs = Date.now()): PomodoroState {
  const remaining = Math.max(1, computeRemainingSeconds(state, nowMs));
  return {
    ...state,
    running: true,
    pausedSecondsLeft: remaining,
    targetEndMs: nowMs + remaining * 1000,
  };
}

export function pausePomodoro(state: PomodoroState, nowMs = Date.now()): PomodoroState {
  const remaining = computeRemainingSeconds(state, nowMs);
  return {
    ...state,
    running: false,
    pausedSecondsLeft: remaining,
    targetEndMs: null,
  };
}

export function resetPomodoro(
  state: PomodoroState,
  mode: PomodoroMode,
  durationSeconds: number,
): PomodoroState {
  return {
    ...state,
    mode,
    running: false,
    pausedSecondsLeft: Math.max(60, Math.round(durationSeconds)),
    targetEndMs: null,
  };
}

export function formatClockSeconds(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = String(Math.floor(safe / 60)).padStart(2, "0");
  const secs = String(safe % 60).padStart(2, "0");
  return `${mins}:${secs}`;
}

export function loadPersistedPomodoro(
  fallbackFocusMinutes = 25,
  fallbackTrackId = "ielts",
): PomodoroState {
  const fallback = createInitialPomodoroState(fallbackFocusMinutes, fallbackTrackId);
  if (typeof window === "undefined") return fallback;
  try {
    const raw = window.localStorage.getItem(POMODORO_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PomodoroState>;
    if (!parsed || typeof parsed !== "object") return fallback;
    const mode: PomodoroMode = parsed.mode === "break" ? "break" : "focus";
    const running = Boolean(parsed.running) && typeof parsed.targetEndMs === "number";
    const pausedSecondsLeft =
      typeof parsed.pausedSecondsLeft === "number" && Number.isFinite(parsed.pausedSecondsLeft)
        ? Math.max(0, parsed.pausedSecondsLeft)
        : fallback.pausedSecondsLeft;
    return {
      mode,
      running,
      pausedSecondsLeft,
      targetEndMs: running ? (parsed.targetEndMs as number) : null,
      selectedTrackId:
        typeof parsed.selectedTrackId === "string" && parsed.selectedTrackId
          ? parsed.selectedTrackId
          : fallbackTrackId,
      selectedTaskId: typeof parsed.selectedTaskId === "string" ? parsed.selectedTaskId : null,
      pomoNote: typeof parsed.pomoNote === "string" ? parsed.pomoNote : "",
      wakeLockActive: Boolean(parsed.wakeLockActive),
    };
  } catch {
    return fallback;
  }
}

export function savePersistedPomodoro(state: PomodoroState): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(POMODORO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore quota/private-mode storage errors cleanly.
  }
}
