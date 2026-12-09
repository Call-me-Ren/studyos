"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { CheckCircle2, ClipboardCheck } from "lucide-react";
import type { Locale } from "@/lib/preferences";
import { evaluatePlacementTest, type PlacementEvaluation } from "@/lib/scheduler";
import { savePlacementOutcome } from "@/lib/store";
import { getAllTrackPacks } from "@/lib/tracks";
import type { Profile } from "@/types/generated";

interface PlacementViewProps {
  locale: Locale;
  profile: Profile;
}

export function PlacementView({ locale, profile }: PlacementViewProps) {
  const t = useTranslations("placement");
  const packs = getAllTrackPacks().filter((p) => p.placementTest !== null);

  const [selectedTrackId, setSelectedTrackId] = useState<string>(packs[0]?.track.id ?? "ielts");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<PlacementEvaluation | null>(null);

  const activePack = packs.find((p) => p.track.id === selectedTrackId) ?? packs[0];
  const test = activePack?.placementTest;

  if (!activePack || !test) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetLevel =
      activePack.track.levels[activePack.track.levels.length - 1] ?? "C1";
    const evaluation = evaluatePlacementTest(activePack, answers, targetLevel);
    await savePlacementOutcome(evaluation.assessment, evaluation.calibratedRoadmap, profile);
    setResult(evaluation);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
      </div>

      {/* Track selector */}
      <div className="flex flex-wrap items-center gap-2">
        {packs.map((pack) => {
          const active = pack.track.id === activePack.track.id;
          return (
            <button
              key={pack.track.id}
              type="button"
              data-testid={`placement-track-${pack.track.id}`}
              onClick={() => {
                setSelectedTrackId(pack.track.id);
                setAnswers({});
                setResult(null);
              }}
              className={`min-h-[44px] cursor-pointer rounded-full px-4 text-sm font-semibold transition-colors ${
                active
                  ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]"
              }`}
            >
              {pack.track.name[locale]}
            </button>
          );
        })}
      </div>

      {result ? (
        <div
          data-testid="placement-result"
          className="space-y-4 rounded-2xl border border-[var(--color-primary)] bg-[var(--color-card)] p-6 shadow-xs"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-[var(--color-success)]" aria-hidden="true" />
            <div>
              <h2 className="text-xl font-bold">
                {t("resultTitle", {
                  level: result.assessment.estimatedLevel,
                  percent: result.percent,
                })}
              </h2>
              <p className="text-sm text-[var(--color-success)]">{t("appliedNotice")}</p>
            </div>
          </div>

          <p className="rounded-lg bg-[var(--color-secondary)] p-3 text-sm text-[var(--color-on-secondary)]">
            {result.matchedRule.recommendation[locale]}
          </p>

          <div className="space-y-3">
            {test.sections.map((sec) =>
              sec.questions.map((q) => {
                const chosen = answers[q.id];
                const correct = q.correctIndex;
                return (
                  <div
                    key={q.id}
                    className="rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-4 text-sm"
                  >
                    <p className="font-medium">{q.prompt[locale]}</p>
                    <p className="mt-1 text-xs text-[var(--color-muted-foreground)]">
                      {chosen === correct ? "✓" : "✕"} {q.options?.[correct ?? 0] ?? ""}
                    </p>
                    {q.explanation ? (
                      <p className="mt-2 text-xs text-[var(--color-muted-foreground)]">
                        <strong>{t("explanation")}:</strong> {q.explanation[locale]}
                      </p>
                    ) : null}
                  </div>
                );
              }),
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              setAnswers({});
              setResult(null);
            }}
            className="min-h-[44px] cursor-pointer rounded-lg border border-[var(--color-border)] px-4 text-sm font-semibold hover:bg-[var(--color-muted)]"
          >
            {t("retake")}
          </button>
        </div>
      ) : (
        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
          <div className="flex items-center gap-2 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-4 text-sm">
            <ClipboardCheck className="h-5 w-5 text-[var(--color-primary)]" aria-hidden="true" />
            <div>
              <p className="font-semibold">{test.title[locale]}</p>
              <p className="text-xs text-[var(--color-muted-foreground)]">
                {test.description[locale]} · {t("estimated", { mins: test.estimatedMinutes })}
              </p>
            </div>
          </div>

          {test.sections.map((section) => (
            <section
              key={section.id}
              className="space-y-4 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs"
            >
              <div>
                <h2 className="text-lg font-bold">{section.title[locale]}</h2>
                <p className="text-xs text-[var(--color-muted-foreground)]">
                  {section.instructions[locale]}
                </p>
              </div>

              <div className="space-y-5">
                {section.questions.map((q, idx) => (
                  <div key={q.id} className="space-y-2.5">
                    {q.passage ? (
                      <blockquote className="rounded-lg border-l-4 border-[var(--track-ielts)] bg-[var(--color-muted)] p-3 text-sm leading-relaxed">
                        {q.passage}
                      </blockquote>
                    ) : null}

                    <p className="text-sm font-semibold">
                      {idx + 1}. {q.prompt[locale]}
                    </p>

                    {q.codeSnippet ? (
                      <pre className="overflow-x-auto rounded-lg bg-[var(--color-muted)] p-3 font-mono text-xs">
                        {q.codeSnippet}
                      </pre>
                    ) : null}

                    <div className="grid gap-2 sm:grid-cols-2">
                      {(q.options ?? []).map((opt, optIdx) => {
                        const checked = answers[q.id] === optIdx;
                        return (
                          <label
                            key={opt}
                            data-testid={`question-${q.id}-opt-${optIdx}`}
                            className={`flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-sm transition-colors ${
                              checked
                                ? "border-[var(--color-primary)] bg-[var(--color-secondary)] font-medium text-[var(--color-on-secondary)]"
                                : "border-[var(--color-border)] bg-[var(--color-background)] hover:bg-[var(--color-muted)]"
                            }`}
                          >
                            <input
                              type="radio"
                              name={q.id}
                              checked={checked}
                              onChange={() =>
                                setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                              }
                              className="h-4 w-4 accent-[var(--color-primary)]"
                            />
                            <span>{opt}</span>
                          </label>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}

          <button
            type="submit"
            data-testid="placement-submit"
            className="min-h-[48px] cursor-pointer rounded-xl bg-[var(--color-primary)] px-6 text-sm font-semibold text-[var(--color-on-primary)] hover:opacity-95"
          >
            {t("submit")}
          </button>
        </form>
      )}
    </div>
  );
}
