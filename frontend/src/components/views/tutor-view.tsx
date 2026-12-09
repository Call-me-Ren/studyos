"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Bot, Send, Sparkles, User } from "lucide-react";
import { getSetting } from "@/lib/db";
import {
  askStudyTutor,
  DEFAULT_GEMINI_MODEL,
  type GeminiModelId,
} from "@/lib/geminiClient";
import type { Locale } from "@/lib/preferences";
import { computeStreak } from "@/lib/streak";
import { getDueCards } from "@/lib/fsrsEngine";
import type {
  DailyLog,
  Enrollment,
  FlashcardDeck,
  PracticeSubmission,
  Profile,
} from "@/types/generated";

interface TutorViewProps {
  locale: Locale;
  profile: Profile;
  enrollments: Enrollment[];
  logs: DailyLog[];
  decks: FlashcardDeck[];
  submissions: PracticeSubmission[];
}

interface ChatTurn {
  role: "user" | "assistant";
  text: string;
}

export function TutorView({
  locale,
  profile,
  enrollments,
  logs,
  decks,
  submissions,
}: TutorViewProps) {
  const t = useTranslations("tutor");
  const [turns, setTurns] = useState<ChatTurn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [prevInteractionId, setPrevInteractionId] = useState<string | undefined>(undefined);

  const learnerContext = useMemo(() => {
    const activeDates = logs
      .filter((l) => (l.sessions ?? []).some((s) => !s.deleted))
      .map((l) => l.date);
    const streak = computeStreak(activeDates, activeDates[activeDates.length - 1] ?? "2026-12-09");
    const dueCount = decks.reduce((acc, d) => acc + getDueCards(d.cards ?? []).length, 0);
    const trackSummary = enrollments
      .filter((e) => e.active)
      .map((e) => `${e.trackId}: ${e.currentLevel} -> ${e.targetLevel}`)
      .join("; ");
    return `Name: ${profile.displayName}, Daily budget: ${profile.dailyMinutes} min, Active tracks: [${trackSummary}], Current streak: ${streak.currentStreak} days, Due flashcards: ${dueCount}, Completed practices: ${submissions.length}`;
  }, [profile, enrollments, logs, decks, submissions]);

  const sendPrompt = async (text: string) => {
    const q = text.trim();
    if (!q || busy) return;
    setTurns((prev) => [...prev, { role: "user", text: q }]);
    setDraft("");
    setBusy(true);
    setError(null);
    try {
      const [apiKey, model] = await Promise.all([
        getSetting("geminiApiKey"),
        getSetting("geminiModel"),
      ]);
      const res = await askStudyTutor({
        apiKey: apiKey ?? "",
        model: (model as GeminiModelId | undefined) ?? DEFAULT_GEMINI_MODEL,
        question: q,
        learnerContext,
        previousInteractionId: prevInteractionId,
        locale,
      });
      setPrevInteractionId(res.interactionId);
      setTurns((prev) => [...prev, { role: "assistant", text: res.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Tutor request failed.");
    } finally {
      setBusy(false);
    }
  };

  const quickPrompts = [
    t("promptPythonHint"),
    t("promptIeltsPlan"),
    t("promptWritingReview"),
  ];

  return (
    <div className="space-y-6" data-testid="tutor-view">
      <div>
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
        <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
      </div>

      <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 py-3 text-xs text-[var(--color-muted-foreground)]">
        <strong className="text-[var(--color-foreground)]">{t("contextLabel")}:</strong>{" "}
        {learnerContext}
      </div>

      <div className="flex flex-wrap gap-2">
        {quickPrompts.map((qp, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => void sendPrompt(qp)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-full border border-[var(--color-border)] bg-[var(--color-card)] px-3.5 text-xs font-medium hover:bg-[var(--color-muted)]"
          >
            <Sparkles className="h-3.5 w-3.5 text-[var(--color-primary)]" aria-hidden="true" />
            <span>{qp}</span>
          </button>
        ))}
      </div>

      <div
        data-testid="tutor-messages"
        className="min-h-[260px] space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-4"
      >
        {turns.length === 0 ? (
          <p className="py-10 text-center text-sm text-[var(--color-muted-foreground)]">
            {t("emptyChat")}
          </p>
        ) : (
          turns.map((turn, idx) => (
            <div
              key={idx}
              className={`flex items-start gap-3 rounded-xl p-3.5 text-sm ${
                turn.role === "user"
                  ? "bg-[var(--color-secondary)] text-[var(--color-on-secondary)]"
                  : "border border-[var(--color-border)] bg-[var(--color-background)]"
              }`}
            >
              {turn.role === "user" ? (
                <User className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <Bot className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" />
              )}
              <div className="whitespace-pre-line leading-relaxed">{turn.text}</div>
            </div>
          ))
        )}
      </div>

      {error ? <p className="text-xs font-semibold text-rose-500">{error}</p> : null}

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void sendPrompt(draft);
        }}
        className="flex gap-2"
      >
        <input
          type="text"
          data-testid="tutor-input"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={t("inputPlaceholder")}
          className="min-h-[44px] flex-1 rounded-xl border border-[var(--color-border)] bg-[var(--color-card)] px-4 text-sm"
        />
        <button
          type="submit"
          data-testid="tutor-send-btn"
          disabled={busy || !draft.trim()}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-on-primary)] disabled:opacity-50"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{busy ? t("thinking") : t("send")}</span>
        </button>
      </form>
    </div>
  );
}
