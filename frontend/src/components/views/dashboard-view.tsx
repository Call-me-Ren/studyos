"use client";

import { useTranslations } from "next-intl";
import { Award, Clock, Flame, TrendingUp } from "lucide-react";
import { addDays, buildHeatmapCells, getStudyDate } from "@/lib/dates";
import type { Locale } from "@/lib/preferences";
import { computeTrackPace } from "@/lib/scheduler";
import { computeStreak } from "@/lib/streak";
import { getAllTrackPacks } from "@/lib/tracks";
import { BADGE_CATALOG, computeXpSummary } from "@/lib/xp";
import type {
  AchievementState,
  DailyLog,
  Enrollment,
  FlashcardDeck,
  Profile,
  RoadmapData,
} from "@/types/generated";

interface DashboardViewProps {
  locale: Locale;
  profile: Profile;
  logs: DailyLog[];
  enrollments: Enrollment[];
  roadmaps: Record<string, RoadmapData | undefined>;
  achievements: AchievementState | undefined;
  decks?: FlashcardDeck[];
}

export function DashboardView({
  locale,
  profile,
  logs,
  enrollments,
  roadmaps,
  achievements,
  decks = [],
}: DashboardViewProps) {
  const t = useTranslations("dashboard");
  const packs = getAllTrackPacks();
  const today = getStudyDate(new Date(), profile.timezone, profile.dayCutoffHour);
  const weekAgo = addDays(today, -6);

  const minutesByDate: Record<string, number> = {};
  const recentMinutesByTrack: Record<string, number> = {};
  let recent7dMinutes = 0;

  for (const log of logs) {
    let daySum = 0;
    for (const s of log.sessions ?? []) {
      if (s.deleted) continue;
      daySum += s.durationMinutes;
      if (log.date >= weekAgo && log.date <= today) {
        recent7dMinutes += s.durationMinutes;
        recentMinutesByTrack[s.trackId] =
          (recentMinutesByTrack[s.trackId] ?? 0) + s.durationMinutes;
      }
    }
    if (daySum > 0) minutesByDate[log.date] = daySum;
  }

  const activeDates = Object.keys(minutesByDate);
  const streak = computeStreak(activeDates, today);
  const roadmapList = Object.values(roadmaps).filter((r): r is RoadmapData => Boolean(r));
  const xp = computeXpSummary(logs, roadmapList, streak.longestStreak, decks);
  const heatmap = buildHeatmapCells(minutesByDate, today, 16);

  const activeEnrollments = enrollments.filter((e) => !e.deleted && e.active !== false);
  const perTrackDailyBudget = Math.max(
    15,
    Math.round((profile.dailyMinutes ?? 90) / Math.max(1, activeEnrollments.length)),
  );

  const unlockedMap = achievements?.unlocked ?? {};
  const unlockedCount = Object.keys(unlockedMap).length;

  const levelSpan = Math.max(1, xp.nextLevelXp - xp.currentLevelFloorXp);
  const levelProgressPct = Math.min(
    100,
    Math.round(((xp.totalXp - xp.currentLevelFloorXp) / levelSpan) * 100),
  );

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
      </div>

      {/* KPI Row */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--color-muted-foreground)]">
            <span>{t("streakTitle")}</span>
            <Flame className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
          </div>
          <div
            data-testid="dashboard-streak"
            className="mt-2 font-mono text-2xl font-bold text-[var(--color-accent)]"
          >
            {t("streakDays", { count: streak.currentStreak })}
          </div>
          <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
            {t("streakLongest", { count: streak.longestStreak })} ·{" "}
            {streak.freezeAvailableThisWeek ? t("freezeReady") : t("freezeUsed")}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--color-muted-foreground)]">
            <span>{t("hoursTitle")}</span>
            <Clock className="h-4 w-4 text-[var(--color-primary)]" aria-hidden="true" />
          </div>
          <div
            data-testid="dashboard-hours"
            className="mt-2 font-mono text-2xl font-bold text-[var(--color-primary)]"
          >
            {t("hoursValue", { hours: (xp.totalMinutes / 60).toFixed(1) })}
          </div>
          <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
            {t("recent7d", { hours: (recent7dMinutes / 60).toFixed(1) })}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--color-muted-foreground)]">
            <span>{t("levelTitle")}</span>
            <Award className="h-4 w-4 text-[var(--track-ielts)]" aria-hidden="true" />
          </div>
          <div
            data-testid="dashboard-xp"
            className="mt-2 font-mono text-2xl font-bold text-[var(--track-ielts)]"
          >
            {t("levelValue", { level: xp.level, xp: xp.totalXp })}
          </div>
          <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[var(--color-muted)]">
            <div
              className="h-full rounded-full bg-[var(--track-ielts)]"
              style={{ width: `${levelProgressPct}%` }}
            />
          </div>
          <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
            {t("nextLevel", { remaining: xp.nextLevelXp - xp.totalXp, next: xp.level + 1 })}
          </p>
        </div>

        <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
          <div className="flex items-center justify-between text-xs font-medium text-[var(--color-muted-foreground)]">
            <span>{t("paceTitle")}</span>
            <TrendingUp className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
          </div>
          <div className="mt-2 font-mono text-2xl font-bold">
            {xp.completedTasks} tasks
          </div>
          <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
            {activeEnrollments.map((e) => e.trackId.toUpperCase()).join(" · ")}
          </p>
        </div>
      </div>

      {/* 16-Week Activity Heatmap */}
      <section className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-base font-semibold">{t("heatmapTitle")}</h2>
          <div className="flex items-center gap-1.5 text-xs text-[var(--color-muted-foreground)]">
            <span>{t("less")}</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="h-3 w-3 rounded-xs"
                style={{
                  backgroundColor:
                    lvl === 0
                      ? "var(--color-muted)"
                      : lvl === 1
                        ? "var(--color-secondary)"
                        : lvl === 2
                          ? "#A5B4FC"
                          : lvl === 3
                            ? "#6366F1"
                            : "var(--color-primary)",
                }}
              />
            ))}
            <span>{t("more")}</span>
          </div>
        </div>

        <div className="overflow-x-auto pb-1">
          <div className="grid grid-flow-col grid-rows-7 gap-1.5" style={{ width: "max-content" }}>
            {heatmap.map((cell) => (
              <div
                key={cell.date}
                title={`${cell.date}: ${cell.minutes}m`}
                className="h-4 w-4 rounded-xs transition-colors"
                style={{
                  backgroundColor:
                    cell.level === 0
                      ? "var(--color-muted)"
                      : cell.level === 1
                        ? "var(--color-secondary)"
                        : cell.level === 2
                          ? "#A5B4FC"
                          : cell.level === 3
                            ? "#6366F1"
                            : "var(--color-primary)",
                }}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Per-track progress & honest pace forecast */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">{t("tracksHeading")}</h2>
        <div className="grid gap-4 md:grid-cols-2">
          {packs.map((pack) => {
            const pace = computeTrackPace(
              pack,
              roadmaps[pack.track.id],
              recentMinutesByTrack[pack.track.id] ?? 0,
              perTrackDailyBudget,
              today,
            );
            const accent =
              pack.track.id === "ielts" ? "var(--track-ielts)" : "var(--track-python)";
            const paceLabel =
              pace.paceStatus === "ahead"
                ? t("paceAhead")
                : pace.paceStatus === "behind"
                  ? t("paceBehind")
                  : t("paceOnTrack");

            return (
              <div
                key={pack.track.id}
                className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-base font-semibold">{pack.track.name[locale]}</span>
                  <span className="rounded-full bg-[var(--color-muted)] px-2.5 py-0.5 text-xs font-semibold">
                    {paceLabel}
                  </span>
                </div>
                <div className="mt-3 flex items-baseline justify-between text-sm">
                  <span className="font-mono font-bold" style={{ color: accent }}>
                    {pace.percentComplete}%
                  </span>
                  <span className="text-xs text-[var(--color-muted-foreground)]">
                    {t("projectedFinish", {
                      date: pace.projectedCompletionDate,
                      days: pace.estimatedDaysRemaining,
                    })}
                  </span>
                </div>
                <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-muted)]">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${pace.percentComplete}%`, backgroundColor: accent }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Badges */}
      <section className="space-y-3">
        <h2 className="text-base font-semibold">
          {t("badgesTitle", { unlocked: unlockedCount, total: BADGE_CATALOG.length })}
        </h2>
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {BADGE_CATALOG.map((badge) => {
            const unlockedAt = unlockedMap[badge.id];
            return (
              <div
                key={badge.id}
                className={`rounded-xl border p-3.5 text-xs transition-colors ${
                  unlockedAt
                    ? "border-[var(--color-primary)] bg-[var(--color-secondary)]"
                    : "border-[var(--color-border)] bg-[var(--color-card)] opacity-60"
                }`}
              >
                <p className="font-semibold">{badge.title[locale]}</p>
                <p className="mt-1 text-[var(--color-muted-foreground)]">
                  {badge.description[locale]}
                </p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
