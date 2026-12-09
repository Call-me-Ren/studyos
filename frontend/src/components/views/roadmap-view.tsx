"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ExternalLink } from "lucide-react";
import type { Locale } from "@/lib/preferences";
import { updateMilestoneStatus } from "@/lib/store";
import { getAllTrackPacks, getResourcesForIds } from "@/lib/tracks";
import type { MilestoneState, Profile, RoadmapData } from "@/types/generated";

interface RoadmapViewProps {
  locale: Locale;
  profile: Profile;
  roadmaps: Record<string, RoadmapData | undefined>;
}

export function RoadmapView({ locale, profile, roadmaps }: RoadmapViewProps) {
  const t = useTranslations("roadmap");
  const packs = getAllTrackPacks();
  const [activeTrackId, setActiveTrackId] = useState<string>(packs[0]?.track.id ?? "ielts");

  const activePack = packs.find((p) => p.track.id === activeTrackId) ?? packs[0];
  const rm = roadmaps[activePack.track.id];
  const statusMap = new Map<string, MilestoneState>();
  for (const m of rm?.milestones ?? []) {
    if (!m.deleted) statusMap.set(m.taskId, m);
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

                  <div className="space-y-2">
                    {week.tasks.map((task) => {
                      const currentStatus = statusMap.get(task.id)?.status ?? "pending";
                      const resources = getResourcesForIds(
                        activePack.track.id,
                        task.resourceRefs ?? [],
                      );

                      return (
                        <div
                          key={task.id}
                          className="flex flex-col gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3.5 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="space-y-1.5">
                            <p className="text-sm font-medium">{task.title[locale]}</p>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-muted-foreground)]">
                              <span className="rounded-md bg-[var(--color-muted)] px-2 py-0.5 font-mono">
                                {task.level}
                              </span>
                              <span>{task.skill}</span>
                              <span>· {task.estMinutes}m</span>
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
                          </div>

                          <select
                            aria-label={task.title[locale]}
                            data-testid={`milestone-select-${task.id}`}
                            value={currentStatus}
                            onChange={(e) =>
                              void updateMilestoneStatus(
                                activePack.track.id,
                                task.id,
                                e.target.value as "pending" | "in_progress" | "done" | "skipped",
                                profile,
                              )
                            }
                            className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold"
                          >
                            <option value="pending">{t("status.pending")}</option>
                            <option value="in_progress">{t("status.in_progress")}</option>
                            <option value="done">{t("status.done")}</option>
                            <option value="skipped">{t("status.skipped")}</option>
                          </select>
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
