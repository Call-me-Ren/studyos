"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { BookOpen, Sparkles, Terminal } from "lucide-react";
import { initializeDefaultsIfNeeded } from "@/lib/store";
import { getAllTrackPacks } from "@/lib/tracks";
import type { Locale } from "@/lib/preferences";

interface OnboardingModalProps {
  locale: Locale;
  onComplete: () => void;
}

export function OnboardingModal({ locale, onComplete }: OnboardingModalProps) {
  const t = useTranslations("onboarding");
  const packs = getAllTrackPacks();

  const [displayName, setDisplayName] = useState("Cuong");
  const [dailyMinutes, setDailyMinutes] = useState(90);
  const [adaptiveMode, setAdaptiveMode] = useState(true);
  const [selectedTracks, setSelectedTracks] = useState<string[]>(packs.map((p) => p.track.id));
  const [saving, setSaving] = useState(false);

  const toggleTrack = (id: string) => {
    setSelectedTracks((prev) =>
      prev.includes(id)
        ? prev.length > 1
          ? prev.filter((x) => x !== id)
          : prev
        : [...prev, id],
    );
  };

  const handleStart = async () => {
    setSaving(true);
    await initializeDefaultsIfNeeded(
      {
        displayName: displayName.trim() || "Learner",
        locale,
        dailyMinutes,
        adaptiveMode,
      },
      selectedTracks,
    );
    setSaving(false);
    onComplete();
  };

  const handleSkip = async () => {
    setSaving(true);
    await initializeDefaultsIfNeeded({ locale }, packs.map((p) => p.track.id));
    setSaving(false);
    onComplete();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      data-testid="onboarding-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div className="w-full max-w-lg rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 shadow-xl sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--color-primary)] text-[var(--color-on-primary)]">
            <Sparkles className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h2 id="onboarding-title" className="text-xl font-bold">
              {t("title")}
            </h2>
            <p className="text-xs text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t("nameLabel")}</span>
            <input
              type="text"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]"
            />
          </label>

          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t("dailyBudgetLabel")}</span>
            <input
              type="number"
              min={15}
              max={480}
              step={15}
              value={dailyMinutes}
              onChange={(e) => setDailyMinutes(Math.max(15, Number(e.target.value) || 60))}
              className="min-h-[44px] w-full rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono text-sm focus-visible:outline-2 focus-visible:outline-[var(--color-ring)]"
            />
          </label>

          <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 text-sm">
            <input
              type="checkbox"
              checked={adaptiveMode}
              onChange={(e) => setAdaptiveMode(e.target.checked)}
              className="h-4 w-4 rounded accent-[var(--color-primary)]"
            />
            <span>{t("adaptiveLabel")}</span>
          </label>

          <div className="space-y-2">
            <span className="block text-sm font-medium">{t("tracksLabel")}</span>
            <div className="grid gap-2.5 sm:grid-cols-2">
              {packs.map((pack) => {
                const active = selectedTracks.includes(pack.track.id);
                return (
                  <button
                    key={pack.track.id}
                    type="button"
                    onClick={() => toggleTrack(pack.track.id)}
                    className={`flex min-h-[52px] cursor-pointer items-center gap-2.5 rounded-xl border p-3 text-left text-sm font-medium transition-colors ${
                      active
                        ? "border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-on-secondary)]"
                        : "border-[var(--color-border)] bg-[var(--color-background)] text-[var(--color-muted-foreground)]"
                    }`}
                  >
                    {pack.track.id === "ielts" ? (
                      <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <Terminal className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                    <span>{pack.track.name[locale]}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSkip()}
            data-testid="onboarding-skip"
            className="min-h-[44px] cursor-pointer rounded-lg border border-[var(--color-border)] px-4 text-sm font-medium text-[var(--color-muted-foreground)] hover:bg-[var(--color-muted)]"
          >
            {t("skipButton")}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleStart()}
            data-testid="onboarding-start"
            className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-on-primary)] hover:opacity-95"
          >
            {t("startButton")}
          </button>
        </div>
      </div>
    </div>
  );
}
