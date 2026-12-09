"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Pause,
  Play,
  PlusCircle,
  RotateCcw,
  Timer,
} from "lucide-react";
import {
  formatClockSeconds,
  type PomodoroMode,
  type PomodoroState,
} from "@/lib/pomodoro";
import type { Locale } from "@/lib/preferences";
import { scheduleTodayTasks } from "@/lib/scheduler";
import { logStudySession, updateMilestoneStatus } from "@/lib/store";
import { getAllTrackPacks } from "@/lib/tracks";
import type {
  DailyLog,
  Enrollment,
  Profile,
  RoadmapData,
  RoadmapTaskTemplate,
} from "@/types/generated";

interface TodayViewProps {
  locale: Locale;
  profile: Profile;
  enrollments: Enrollment[];
  roadmaps: Record<string, RoadmapData | undefined>;
  todayLog: DailyLog | undefined;
  pomodoro: PomodoroState;
  secondsLeft: number;
  onUpdatePomodoro: (patch: Partial<PomodoroState>) => void;
  onTogglePomodoro: () => void;
  onResetPomodoro: (nextMode?: PomodoroMode) => void;
  onStartTaskFocus: (trackId: string, taskId: string) => void;
  onLaunchTask?: (trackId: string, task: RoadmapTaskTemplate) => void;
}

export function TodayView({
  locale,
  profile,
  enrollments,
  roadmaps,
  todayLog,
  pomodoro,
  secondsLeft,
  onUpdatePomodoro,
  onTogglePomodoro,
  onResetPomodoro,
  onStartTaskFocus,
  onLaunchTask,
}: TodayViewProps) {
  const t = useTranslations("today");
  const packs = getAllTrackPacks();

  const todaySessions = (todayLog?.sessions ?? []).filter((s) => !s.deleted);
  const todayMinutes = todaySessions.reduce((acc, s) => acc + s.durationMinutes, 0);

  const scheduled = scheduleTodayTasks(
    packs,
    enrollments,
    roadmaps,
    todayMinutes,
    profile.dailyMinutes ?? 90,
    profile.adaptiveMode ?? true,
  );

  // Quick manual log state
  const [manualTrackId, setManualTrackId] = useState<string>(packs[0]?.track.id ?? "ielts");
  const [manualMinutes, setManualMinutes] = useState<number>(25);
  const [manualNote, setManualNote] = useState<string>("");

  const focusDefaultSec = (profile.pomodoroMinutes ?? 25) * 60;
  const breakDefaultSec = (profile.breakMinutes ?? 5) * 60;
  const clockFormatted = formatClockSeconds(secondsLeft);

  const completedMilestones = packs.flatMap((pack) => {
    const rm = roadmaps[pack.track.id];
    const doneIds = new Set(
      (rm?.milestones ?? [])
        .filter((m) => !m.deleted && (m.status === "done" || m.status === "skipped"))
        .map((m) => m.taskId),
    );
    const allTasks = pack.roadmapTemplate?.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks)) ?? [];
    return allTasks
      .filter((task) => doneIds.has(task.id))
      .map((task) => ({ trackId: pack.track.id, task }));
  }).slice(0, 4);

  const handleSavePomodoro = async () => {
    const totalSec = pomodoro.mode === "focus" ? focusDefaultSec : breakDefaultSec;
    const elapsedMin = Math.max(
      1,
      Math.round((totalSec - secondsLeft) / 60) || (profile.pomodoroMinutes ?? 25),
    );
    await logStudySession({
      trackId: pomodoro.selectedTrackId,
      taskId: pomodoro.selectedTaskId,
      durationMinutes: elapsedMin,
      mode: "pomodoro",
      notes: pomodoro.pomoNote.trim(),
      profile,
    });
    onResetPomodoro("focus");
    onUpdatePomodoro({ pomoNote: "" });
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (manualMinutes < 1) return;
    await logStudySession({
      trackId: manualTrackId,
      durationMinutes: manualMinutes,
      mode: "free",
      notes: manualNote.trim(),
      profile,
    });
    setManualNote("");
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <span
          data-testid="today-budget-pill"
          className="inline-flex items-center rounded-full bg-[var(--color-secondary)] px-3 py-1 font-mono text-xs font-semibold text-[var(--color-on-secondary)]"
        >
          {t("budget", { logged: todayMinutes, budget: profile.dailyMinutes ?? 90 })}
        </span>
      </div>

      <p className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-2.5 text-xs text-[var(--color-muted-foreground)]">
        {t("howToStudyHint")}
      </p>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Scheduled Tasks + Manual Log + Sessions */}
        <div className="space-y-6 lg:col-span-7">
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">{t("tasksHeading")}</h2>
            {scheduled.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-6 text-sm text-[var(--color-muted-foreground)]">
                {t("emptyTasks")}
              </div>
            ) : (
              <div className="space-y-3">
                {scheduled.map(({ trackId, task, week }) => {
                  const isIelts = trackId === "ielts";
                  const accent = isIelts ? "var(--track-ielts)" : "var(--track-python)";
                  return (
                    <div
                      key={task.id}
                      data-testid={`today-task-${task.id}`}
                      className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-xs sm:flex-row sm:items-center sm:justify-between"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white"
                            style={{ backgroundColor: accent }}
                          >
                            {trackId.toUpperCase()}
                          </span>
                          <span className="text-xs text-[var(--color-muted-foreground)]">
                            {t("weekLabel", { week })} · {task.skill} ·{" "}
                            {t("minutesUnit", { mins: task.estMinutes })}
                          </span>
                        </div>
                        <p className="text-sm font-medium">{task.title[locale]}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        {onLaunchTask ? (
                          <button
                            type="button"
                            data-testid={`today-launch-${task.id}`}
                            onClick={() => onLaunchTask(trackId, task)}
                            className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3 text-xs font-semibold text-[var(--color-on-primary)] hover:opacity-95"
                          >
                            <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{t("studyNow")}</span>
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => onStartTaskFocus(trackId, task.id)}
                          className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-secondary)] px-3 text-xs font-semibold text-[var(--color-on-secondary)] hover:opacity-90"
                        >
                          <Play className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{t("startFocus")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void updateMilestoneStatus(trackId, task.id, "done", profile)
                          }
                          aria-label={t("markDone")}
                          className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] px-3 text-xs font-medium hover:bg-[var(--color-muted)]"
                        >
                          <Check className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Quick manual log */}
          <form
            onSubmit={(e) => void handleManualSubmit(e)}
            className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 shadow-xs"
          >
            <div className="flex items-center gap-2">
              <PlusCircle className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
              <h3 className="text-sm font-semibold">{t("manualLogTitle")}</h3>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="space-y-1 text-xs">
                <span className="text-[var(--color-muted-foreground)]">{t("trackLabel")}</span>
                <select
                  value={manualTrackId}
                  onChange={(e) => setManualTrackId(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-2.5 text-sm"
                >
                  {packs.map((p) => (
                    <option key={p.track.id} value={p.track.id}>
                      {p.track.name[locale]}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1 text-xs">
                <span className="text-[var(--color-muted-foreground)]">{t("minutesLabel")}</span>
                <input
                  type="number"
                  min={1}
                  max={360}
                  value={manualMinutes}
                  onChange={(e) => setManualMinutes(Number(e.target.value) || 25)}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono text-sm"
                />
              </label>

              <label className="space-y-1 text-xs">
                <span className="text-[var(--color-muted-foreground)]">{t("notesLabel")}</span>
                <input
                  type="text"
                  value={manualNote}
                  placeholder={t("notesPlaceholder")}
                  onChange={(e) => setManualNote(e.target.value)}
                  className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
                />
              </label>
            </div>
            <button
              type="submit"
              data-testid="manual-log-submit"
              className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)] hover:opacity-95"
            >
              {t("addLog")}
            </button>
          </form>

          {completedMilestones.length > 0 ? (
            <section className="space-y-2">
              <h3 className="text-sm font-semibold text-[var(--color-muted-foreground)]">
                {t("completedUndoHeading")}
              </h3>
              <ul className="space-y-2">
                {completedMilestones.map(({ trackId, task }) => (
                  <li
                    key={task.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-xs"
                  >
                    <span className="truncate font-medium">
                      [{trackId.toUpperCase()}] {task.title[locale]}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        void updateMilestoneStatus(trackId, task.id, "pending", profile)
                      }
                      className="min-h-[34px] shrink-0 cursor-pointer rounded-md border border-[var(--color-border)] px-2.5 font-semibold hover:bg-[var(--color-muted)]"
                    >
                      {t("reopenPending")}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Today's sessions list */}
          <section className="space-y-2">
            <h3 className="text-sm font-semibold">{t("recentSessions")}</h3>
            {todaySessions.length === 0 ? (
              <p className="text-sm text-[var(--color-muted-foreground)]">{t("noSessions")}</p>
            ) : (
              <ul className="space-y-2" data-testid="today-sessions-list">
                {todaySessions.map((s) => (
                  <li
                    key={s.id}
                    className="flex items-center justify-between rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 py-2 text-sm"
                  >
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
                      <span className="font-semibold uppercase">{s.trackId}</span>
                      {s.notes ? (
                        <span className="text-[var(--color-muted-foreground)]">· {s.notes}</span>
                      ) : null}
                    </div>
                    <span className="font-mono text-xs font-semibold">
                      {t("minutesUnit", { mins: s.durationMinutes })}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right: Pomodoro Focus Panel */}
        <div className="lg:col-span-5">
          <div className="sticky top-20 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-xs">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Timer className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
                <h2 className="text-base font-semibold">{t("pomodoroTitle")}</h2>
              </div>
              <div className="flex gap-1 rounded-lg bg-[var(--color-muted)] p-1 text-xs">
                <button
                  type="button"
                  onClick={() => onResetPomodoro("focus")}
                  className={`min-h-[32px] cursor-pointer rounded-md px-2.5 font-medium ${
                    pomodoro.mode === "focus"
                      ? "bg-[var(--color-card)] text-[var(--color-foreground)] shadow-xs"
                      : "text-[var(--color-muted-foreground)]"
                  }`}
                >
                  {t("focusMode")}
                </button>
                <button
                  type="button"
                  onClick={() => onResetPomodoro("break")}
                  className={`min-h-[32px] cursor-pointer rounded-md px-2.5 font-medium ${
                    pomodoro.mode === "break"
                      ? "bg-[var(--color-card)] text-[var(--color-foreground)] shadow-xs"
                      : "text-[var(--color-muted-foreground)]"
                  }`}
                >
                  {t("breakMode")}
                </button>
              </div>
            </div>

            <div className="my-6 text-center">
              <div
                data-testid="pomodoro-clock"
                className="font-mono text-5xl font-bold tracking-tight tabular-nums"
              >
                {clockFormatted}
              </div>
            </div>

            <div className="space-y-3">
              <select
                aria-label={t("trackLabel")}
                value={pomodoro.selectedTrackId}
                onChange={(e) => onUpdatePomodoro({ selectedTrackId: e.target.value })}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
              >
                {packs.map((p) => (
                  <option key={p.track.id} value={p.track.id}>
                    {p.track.name[locale]}
                  </option>
                ))}
              </select>

              <input
                type="text"
                value={pomodoro.pomoNote}
                onChange={(e) => onUpdatePomodoro({ pomoNote: e.target.value })}
                placeholder={t("notesPlaceholder")}
                className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
              />

              <label className="flex min-h-[36px] cursor-pointer items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
                <input
                  type="checkbox"
                  checked={pomodoro.wakeLockActive}
                  onChange={(e) => onUpdatePomodoro({ wakeLockActive: e.target.checked })}
                  className="h-4 w-4 accent-[var(--color-primary)]"
                />
                <span>{t("wakeLock")}</span>
              </label>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  data-testid="pomodoro-toggle"
                  onClick={onTogglePomodoro}
                  className="inline-flex min-h-[44px] flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)] hover:opacity-95"
                >
                  {pomodoro.running ? (
                    <>
                      <Pause className="h-4 w-4" aria-hidden="true" />
                      <span>{t("pause")}</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4" aria-hidden="true" />
                      <span>{t("start")}</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onResetPomodoro()}
                  aria-label={t("reset")}
                  className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-lg border border-[var(--color-border)] px-3 hover:bg-[var(--color-muted)]"
                >
                  <RotateCcw className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <button
                type="button"
                data-testid="pomodoro-save"
                onClick={() => void handleSavePomodoro()}
                className="min-h-[44px] w-full cursor-pointer rounded-lg border border-[var(--color-border)] bg-[var(--color-secondary)] px-4 text-sm font-semibold text-[var(--color-on-secondary)] hover:opacity-90"
              >
                {t("completeAndLog")}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
