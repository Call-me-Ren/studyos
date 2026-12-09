"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BookOpen, ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/preferences";
import { updateMilestoneStatus } from "@/lib/store";
import { getAllTrackPacks, getResourcesForIds } from "@/lib/tracks";
import type {
  MilestoneState,
  Profile,
  RoadmapData,
  RoadmapTaskTemplate,
} from "@/types/generated";

interface RoadmapViewProps {
  locale: Locale;
  profile: Profile;
  roadmaps: Record<string, RoadmapData | undefined>;
  onLaunchTask?: (trackId: string, task: RoadmapTaskTemplate) => void;
}

const STATUS_OPTIONS: Array<"pending" | "in_progress" | "done" | "skipped"> = [
  "pending",
  "in_progress",
  "done",
  "skipped",
];

export function RoadmapView({ locale, profile, roadmaps, onLaunchTask }: RoadmapViewProps) {
  const t = useTranslations("roadmap");
  const packs = getAllTrackPacks();
  const [activeTrackId, setActiveTrackId] = useState<string>(packs[0]?.track.id ?? "ielts");

  const activePack = packs.find((p) => p.track.id === activeTrackId) ?? packs[0];
  const rm = roadmaps[activePack.track.id];
  const statusMap = new Map<string, MilestoneState>();
  for (const m of rm?.milestones ?? []) {
    if (m.deleted) continue;
    const prev = statusMap.get(m.taskId);
    if (!prev || m.updatedAt >= prev.updatedAt) {
      statusMap.set(m.taskId, m);
    }
  }

  const allTasks =
    activePack.roadmapTemplate?.phases.flatMap((p) => p.weeks.flatMap((w) => w.tasks)) ?? [];
  const doneCount = allTasks.filter((task) => {
    const st = statusMap.get(task.id)?.status;
    return st === "done" || st === "skipped";
  }).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
      </div>

      {/* Track Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {packs.map((pack) => {
            const selected = pack.track.id === activePack.track.id;
            return (
              <button
                key={pack.track.id}
                type="button"
                data-testid={`roadmap-tab-${pack.track.id}`}
                onClick={() => setActiveTrackId(pack.track.id)}
                className={`min-h-[44px] cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${
                  selected
                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
                }`}
              >
                {pack.track.name[locale]}
              </button>
            );
          })}
        </div>
        <span className="font-mono text-xs font-semibold text-[var(--color-muted-foreground)]">
          {t("doneCount", { done: doneCount, total: allTasks.length })}
        </span>
      </div>

      {/* Phases & Weeks */}
      <div className="space-y-6">
        {activePack.roadmapTemplate?.phases.map((phase) => (
          <section
            key={phase.id}
            className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs"
          >
            <h2 className="text-lg font-bold">{phase.title[locale]}</h2>

            <div className="space-y-4">
              {phase.weeks.map((week) => (
                <div key={week.week} className="space-y-2.5">
                  <h3 className="text-sm font-semibold text-[var(--color-muted-foreground)]">
                    {week.title[locale]}
                  </h3>

                  <div className="space-y-2.5">
                    {week.tasks.map((task) => {
                      const currentStatus = statusMap.get(task.id)?.status ?? "pending";
                      const resources = getResourcesForIds(
                        activePack.track.id,
                        task.resourceRefs ?? [],
                      );

                      return (
                        <div
                          key={task.id}
                          className="space-y-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4"
                        >
                          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-1.5">
                              <p className="text-sm font-semibold">{task.title[locale]}</p>
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
                                <span className="rounded-md bg-[var(--color-muted)] px-2 py-0.5 font-mono">
                                  {task.level}
                                </span>
                                <span>{task.skill}</span>
                                <span>· {task.estMinutes}m</span>
                              </div>
                            </div>

                            {onLaunchTask ? (
                              <button
                                type="button"
                                data-testid={`roadmap-launch-${task.id}`}
                                onClick={() => onLaunchTask(activePack.track.id, task)}
                                className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-3.5 text-xs font-semibold text-[var(--color-on-primary)] hover:opacity-95"
                              >
                                <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>{t("studyNow")}</span>
                              </button>
                            ) : null}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            {/* One-tap Status Pills (works identically in Light & Dark Mode) */}
                            <div
                              role="group"
                              aria-label={task.title[locale]}
                              className="inline-flex flex-wrap gap-1 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] p-1"
                            >
                              {STATUS_OPTIONS.map((st) => {
                                const active = currentStatus === st;
                                return (
                                  <button
                                    key={st}
                                    type="button"
                                    aria-pressed={active}
                                    data-testid={`milestone-status-${task.id}-${st}`}
                                    onClick={() =>
                                      void updateMilestoneStatus(
                                        activePack.track.id,
                                        task.id,
                                        st,
                                        profile,
                                      )
                                    }
                                    className={`min-h-[34px] cursor-pointer rounded-md px-2.5 text-xs font-semibold transition-colors ${
                                      active
                                        ? st === "done"
                                          ? "bg-[var(--color-success)] text-white"
                                          : st === "in_progress"
                                            ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                                            : "bg-[var(--color-secondary)] text-[var(--color-on-secondary)]"
                                        : "text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)] hover:text-[var(--color-foreground)]"
                                    }`}
                                  >
                                    {t(`status.${st}`)}
                                  </button>
                                );
                              })}
                            </div>

                            {resources.length > 0 ? (
                              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
                                <span>{t("externalRef")}:</span>
                                {resources.map((res) => (
                                  <a
                                    key={res.id}
                                    href={res.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 font-medium text-[var(--color-primary)] hover:underline"
                                  >
                                    <span>{res.title[locale]}</span>
                                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                  </a>
                                ))}
                              </div>
                            ) : null}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
