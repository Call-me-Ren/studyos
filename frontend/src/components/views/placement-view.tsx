"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Award, CheckCircle2, ClipboardCheck } from "lucide-react";
import { evaluateFullIeltsMockTest, type MockTestOutcome } from "@/lib/mockTest";
import type { Locale } from "@/lib/preferences";
import { gradePracticeMcqs } from "@/lib/practice";
import { evaluatePlacementTest, type PlacementEvaluation } from "@/lib/scheduler";
import { saveMockTestOutcome, savePlacementOutcome } from "@/lib/store";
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
  const [examMode, setExamMode] = useState<"placement" | "mock">("placement");
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [result, setResult] = useState<PlacementEvaluation | null>(null);

  // Full IELTS Mock Exam state
  const ieltsPack = useMemo(
    () => getAllTrackPacks().find((p) => p.track.id === "ielts"),
    [],
  );
  const listeningEx =
    ieltsPack?.exercises.find((e) => e.id === "ielts-listening-library-tour") ??
    ieltsPack?.exercises.find((e) => e.kind === "ielts-listening");
  const readingEx =
    ieltsPack?.exercises.find((e) => e.id === "ielts-reading-urban-microclimates") ??
    ieltsPack?.exercises.find((e) => e.kind === "ielts-reading");
  const writingEx = ieltsPack?.exercises.find((e) => e.kind === "ielts-writing");

  const [mockAnswers, setMockAnswers] = useState<Record<string, number>>({});
  const [mockWriting, setMockWriting] = useState("");
  const [mockSpeakingBand, setMockSpeakingBand] = useState<number>(6.0);
  const [mockOutcome, setMockOutcome] = useState<MockTestOutcome | null>(null);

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

  const handleSubmitMock = async (e: React.FormEvent) => {
    e.preventDefault();
    const listSummary = gradePracticeMcqs(listeningEx?.questions ?? [], mockAnswers);
    const readSummary = gradePracticeMcqs(readingEx?.questions ?? [], mockAnswers);
    const outcome = evaluateFullIeltsMockTest({
      listeningCorrect: listSummary.correctCount,
      listeningTotal: listSummary.totalCount,
      readingCorrect: readSummary.correctCount,
      readingTotal: readSummary.totalCount,
      writingText: mockWriting,
      speakingBandSelfOrAi: mockSpeakingBand,
    });
    await saveMockTestOutcome(outcome.assessment, profile);
    setMockOutcome(outcome);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
        </div>

        <div className="inline-flex rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] p-1">
          <button
            type="button"
            data-testid="mode-placement-test"
            onClick={() => setExamMode("placement")}
            className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 text-xs font-semibold ${
              examMode === "placement"
                ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                : "text-[var(--color-muted-foreground)]"
            }`}
          >
            {t("placementModeBtn")}
          </button>
          <button
            type="button"
            data-testid="mode-mock-exam"
            onClick={() => setExamMode("mock")}
            className={`min-h-[40px] cursor-pointer rounded-lg px-3.5 text-xs font-semibold ${
              examMode === "mock"
                ? "bg-[var(--color-track-ielts)] text-white"
                : "text-[var(--color-muted-foreground)]"
            }`}
          >
            {t("mockModeBtn")}
          </button>
        </div>
      </div>

      {examMode === "mock" ? (
        <div className="space-y-5" data-testid="mock-exam-view">
          {mockOutcome ? (
            <div
              data-testid="mock-exam-result"
              className="space-y-4 rounded-2xl border border-[var(--color-track-ielts)] bg-[var(--color-card)] p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Award className="h-6 w-6 text-[var(--color-track-ielts)]" aria-hidden="true" />
                  <h2 className="text-xl font-bold">
                    {t("mockOverallBand", { band: mockOutcome.overallBand.toFixed(1) })}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setMockOutcome(null)}
                  className="min-h-[40px] cursor-pointer rounded-lg border border-[var(--color-border)] px-3 text-xs font-semibold"
                >
                  {t("retake")}
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-[var(--color-border)] p-3 text-center">
                  <span className="block text-xs text-[var(--color-muted-foreground)]">Listening</span>
                  <strong className="font-mono text-lg">{mockOutcome.listeningBand.toFixed(1)}</strong>
                </div>
                <div className="rounded-xl border border-[var(--color-border)] p-3 text-center">
                  <span className="block text-xs text-[var(--color-muted-foreground)]">Reading</span>
                  <strong className="font-mono text-lg">{mockOutcome.readingBand.toFixed(1)}</strong>
                </div>
                <div className="rounded-xl border border-[var(--color-border)] p-3 text-center">
                  <span className="block text-xs text-[var(--color-muted-foreground)]">Writing</span>
                  <strong className="font-mono text-lg">{mockOutcome.writingBand.toFixed(1)}</strong>
                </div>
                <div className="rounded-xl border border-[var(--color-border)] p-3 text-center">
                  <span className="block text-xs text-[var(--color-muted-foreground)]">Speaking</span>
                  <strong className="font-mono text-lg">{mockOutcome.speakingBand.toFixed(1)}</strong>
                </div>
              </div>
              <p className="text-xs text-[var(--color-success)]">{t("mockSavedNotice")}</p>
            </div>
          ) : (
            <form onSubmit={(e) => void handleSubmitMock(e)} className="space-y-5">
              {listeningEx ? (
                <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                  <h2 className="text-base font-bold">1. Listening — {listeningEx.title[locale]}</h2>
                  {(listeningEx.questions ?? []).map((q, idx) => (
                    <div key={q.id} className="space-y-1.5">
                      <p className="text-sm font-semibold">
                        {idx + 1}. {q.prompt[locale]}
                      </p>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            data-testid={`mock-q-${q.id}-opt-${optIdx}`}
                            onClick={() =>
                              setMockAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`min-h-[40px] cursor-pointer rounded-lg border px-3 text-left text-xs ${
                              mockAnswers[q.id] === optIdx
                                ? "border-[var(--color-track-ielts)] bg-[var(--color-track-ielts)]/10 font-semibold"
                                : "border-[var(--color-border)]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              ) : null}

              {readingEx ? (
                <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                  <h2 className="text-base font-bold">2. Reading — {readingEx.title[locale]}</h2>
                  {readingEx.passage ? (
                    <p className="max-h-40 overflow-y-auto rounded-lg bg-[var(--color-background)] p-3 text-xs leading-relaxed">
                      {readingEx.passage}
                    </p>
                  ) : null}
                  {(readingEx.questions ?? []).map((q, idx) => (
                    <div key={q.id} className="space-y-1.5">
                      <p className="text-sm font-semibold">
                        {idx + 1}. {q.prompt[locale]}
                      </p>
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {q.options.map((opt, optIdx) => (
                          <button
                            key={optIdx}
                            type="button"
                            data-testid={`mock-q-${q.id}-opt-${optIdx}`}
                            onClick={() =>
                              setMockAnswers((prev) => ({ ...prev, [q.id]: optIdx }))
                            }
                            className={`min-h-[40px] cursor-pointer rounded-lg border px-3 text-left text-xs ${
                              mockAnswers[q.id] === optIdx
                                ? "border-[var(--color-track-ielts)] bg-[var(--color-track-ielts)]/10 font-semibold"
                                : "border-[var(--color-border)]"
                            }`}
                          >
                            {opt}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </section>
              ) : null}

              <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                <h2 className="text-base font-bold">
                  3. Writing — {writingEx?.title[locale] ?? "Task 2"}
                </h2>
                <textarea
                  rows={5}
                  data-testid="mock-writing-input"
                  value={mockWriting}
                  onChange={(e) => setMockWriting(e.target.value)}
                  placeholder={t("mockWritingPlaceholder")}
                  className="w-full rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] p-3 text-sm"
                />
              </section>

              <section className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5">
                <h2 className="text-base font-bold">4. Speaking Self / AI Band</h2>
                <label className="flex items-center gap-3 text-sm">
                  <span>{t("mockSpeakingSelect")}</span>
                  <select
                    value={mockSpeakingBand}
                    onChange={(e) => setMockSpeakingBand(Number(e.target.value))}
                    className="min-h-[40px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 font-mono"
                  >
                    {[4.5, 5.0, 5.5, 6.0, 6.5, 7.0, 7.5, 8.0].map((b) => (
                      <option key={b} value={b}>
                        {b.toFixed(1)}
                      </option>
                    ))}
                  </select>
                </label>
              </section>

              <button
                type="submit"
                data-testid="submit-mock-exam-btn"
                className="min-h-[48px] cursor-pointer rounded-xl bg-[var(--color-track-ielts)] px-6 text-sm font-semibold text-white"
              >
                {t("submitMockExam")}
              </button>
            </form>
          )}
        </div>
      ) : (
        <>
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
        </>
      )}
    </div>
  );
}
