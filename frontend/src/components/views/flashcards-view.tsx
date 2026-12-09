"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Download, Layers, Plus, RotateCw, Upload } from "lucide-react";
import {
  cardsToCsv,
  csvToCards,
  getDueCards,
  previewIntervals,
  type FlashcardRating,
} from "@/lib/fsrsEngine";
import type { Locale } from "@/lib/preferences";
import { addCardsToDeck, ensureStarterDecks, reviewFlashcard } from "@/lib/store";
import { createUlid } from "@/lib/ulid";
import type { FlashcardDeck } from "@/types/generated";

interface FlashcardsViewProps {
  locale: Locale;
  decks: FlashcardDeck[];
  initialTrackId?: string;
}

export function FlashcardsView({ locale, decks, initialTrackId }: FlashcardsViewProps) {
  const t = useTranslations("flashcards");
  const [selectedDeckId, setSelectedDeckId] = useState<string>(() => {
    if (initialTrackId) {
      const match = decks.find((d) => d.trackId === initialTrackId);
      if (match) return match.deckId;
    }
    return decks[0]?.deckId ?? "ielts-awl-core";
  });
  const [revealed, setRevealed] = useState(false);
  const [adding, setAdding] = useState(false);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [example, setExample] = useState("");
  const [tagsText, setTagsText] = useState("");
  const [csvNotice, setCsvNotice] = useState<string | null>(null);

  const activeDeck = decks.find((d) => d.deckId === selectedDeckId) ?? decks[0];
  const dueCards = activeDeck ? getDueCards(activeDeck.cards ?? []) : [];
  const currentCard = dueCards[0];

  const handleGrade = async (rating: FlashcardRating) => {
    if (!activeDeck || !currentCard) return;
    await reviewFlashcard(activeDeck.deckId, currentCard.id, rating);
    setRevealed(false);
  };

  const handleAddCard = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDeck || !front.trim() || !back.trim()) return;
    const now = new Date().toISOString();
    await addCardsToDeck(
      activeDeck.deckId,
      [
        {
          id: createUlid(),
          createdAt: now,
          updatedAt: now,
          deleted: false,
          trackId: activeDeck.trackId,
          front: front.trim(),
          back: back.trim(),
          example: example.trim(),
          tags: tagsText
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
        },
      ],
      activeDeck.trackId,
    );
    setFront("");
    setBack("");
    setExample("");
    setTagsText("");
    setAdding(false);
  };

  const handleExportCsv = () => {
    if (!activeDeck) return;
    const csv = cardsToCsv(activeDeck.cards ?? []);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeDeck.deckId}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeDeck) return;
    const text = await file.text();
    const cards = csvToCards(text, activeDeck.trackId);
    if (cards.length > 0) {
      await addCardsToDeck(activeDeck.deckId, cards, activeDeck.trackId);
      setCsvNotice(t("importedCount", { count: cards.length }));
    }
  };

  const intervals = currentCard ? previewIntervals(currentCard) : null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("title")}</h1>
          <p className="mt-1 text-sm text-[var(--color-muted-foreground)]">{t("subtitle")}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {decks.length === 0 ? (
            <button
              type="button"
              onClick={() => void ensureStarterDecks()}
              className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-4 text-sm font-semibold text-[var(--color-on-primary)]"
            >
              {t("loadStarterDecks")}
            </button>
          ) : null}

          {activeDeck ? (
            <>
              <button
                type="button"
                data-testid="add-card-toggle"
                onClick={() => setAdding((v) => !v)}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold hover:bg-[var(--color-muted)]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span>{t("addCard")}</span>
              </button>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold hover:bg-[var(--color-muted)]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                <span>CSV</span>
              </button>
              <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-lg border border-[var(--color-border)] bg-[var(--color-card)] px-3 text-xs font-semibold hover:bg-[var(--color-muted)]">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{t("importCsv")}</span>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => void handleImportCsv(e)}
                  className="hidden"
                />
              </label>
            </>
          ) : null}
        </div>
      </div>

      {csvNotice ? (
        <p className="text-xs font-semibold text-[var(--color-success)]">{csvNotice}</p>
      ) : null}

      {/* Deck Tabs */}
      {decks.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {decks.map((deck) => {
            const due = getDueCards(deck.cards ?? []).length;
            const active = deck.deckId === activeDeck?.deckId;
            return (
              <button
                key={deck.deckId}
                type="button"
                data-testid={`deck-tab-${deck.deckId}`}
                onClick={() => {
                  setSelectedDeckId(deck.deckId);
                  setRevealed(false);
                }}
                className={`inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-4 text-sm font-semibold transition-colors ${
                  active
                    ? "bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                    : "border border-[var(--color-border)] bg-[var(--color-card)] text-[var(--color-muted-foreground)]"
                }`}
              >
                <Layers className="h-4 w-4" aria-hidden="true" />
                <span>{deck.title[locale]}</span>
                <span className="rounded-full bg-black/15 px-2 py-0.5 font-mono text-xs">
                  {due}
                </span>
              </button>
            );
          })}
        </div>
      ) : null}

      {/* Add Card Form */}
      {adding && activeDeck ? (
        <form
          onSubmit={(e) => void handleAddCard(e)}
          className="space-y-3 rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-5 shadow-xs"
        >
          <h2 className="text-base font-bold">{t("addCard")}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              type="text"
              value={front}
              onChange={(e) => setFront(e.target.value)}
              placeholder={t("frontPlaceholder")}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
            />
            <input
              required
              type="text"
              value={back}
              onChange={(e) => setBack(e.target.value)}
              placeholder={t("backPlaceholder")}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
            />
            <input
              type="text"
              value={example}
              onChange={(e) => setExample(e.target.value)}
              placeholder={t("examplePlaceholder")}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
            />
            <input
              type="text"
              value={tagsText}
              onChange={(e) => setTagsText(e.target.value)}
              placeholder={t("tagsPlaceholder")}
              className="min-h-[44px] rounded-lg border border-[var(--color-border)] bg-[var(--color-background)] px-3 text-sm"
            />
          </div>
          <button
            type="submit"
            data-testid="save-new-card"
            className="min-h-[44px] cursor-pointer rounded-lg bg-[var(--color-primary)] px-5 text-sm font-semibold text-[var(--color-on-primary)]"
          >
            {t("saveCard")}
          </button>
        </form>
      ) : null}

      {/* Review Card Stage */}
      {activeDeck ? (
        currentCard ? (
          <div
            data-testid="flashcard-stage"
            className="mx-auto max-w-2xl rounded-2xl border border-[var(--color-border)] bg-[var(--color-card)] p-6 text-center shadow-xs sm:p-10"
          >
            <div className="mb-4 flex items-center justify-center gap-2 text-xs">
              <span className="rounded-full bg-[var(--color-secondary)] px-3 py-1 font-mono font-semibold text-[var(--color-on-secondary)]">
                {t("dueCounter", { count: dueCards.length })}
              </span>
              {(currentCard.tags ?? []).map((tag) => (
                <span
                  key={tag}
                  className="rounded-full bg-[var(--color-muted)] px-2.5 py-1 text-[var(--color-muted-foreground)]"
                >
                  #{tag}
                </span>
              ))}
            </div>

            <h2 data-testid="flashcard-front" className="text-2xl font-bold sm:text-3xl">
              {currentCard.front}
            </h2>

            {revealed ? (
              <div className="mt-6 space-y-4 border-t border-[var(--color-border)] pt-6">
                <p
                  data-testid="flashcard-back"
                  className="text-lg font-semibold text-[var(--color-primary)]"
                >
                  {currentCard.back}
                </p>
                {currentCard.example ? (
                  <p className="rounded-xl bg-[var(--color-muted)] p-3 font-mono text-xs text-[var(--color-muted-foreground)]">
                    {currentCard.example}
                  </p>
                ) : null}

                {intervals ? (
                  <div className="grid grid-cols-2 gap-2 pt-2 sm:grid-cols-4">
                    {(
                      [
                        ["again", t("rateAgain"), "text-[var(--color-destructive)]"],
                        ["hard", t("rateHard"), "text-[var(--color-accent)]"],
                        ["good", t("rateGood"), "text-[var(--color-primary)]"],
                        ["easy", t("rateEasy"), "text-[var(--color-success)]"],
                      ] as const
                    ).map(([rating, label, colorCls]) => (
                      <button
                        key={rating}
                        type="button"
                        data-testid={`fsrs-rate-${rating}`}
                        onClick={() => void handleGrade(rating)}
                        className="flex min-h-[52px] cursor-pointer flex-col items-center justify-center rounded-xl border border-[var(--color-border)] bg-[var(--color-background)] px-3 py-2 hover:bg-[var(--color-muted)]"
                      >
                        <span className={`text-sm font-bold ${colorCls}`}>{label}</span>
                        <span className="font-mono text-xs text-[var(--color-muted-foreground)]">
                          {intervals[rating]}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : null}
              </div>
            ) : (
              <div className="mt-8">
                <button
                  type="button"
                  data-testid="flashcard-reveal"
                  onClick={() => setRevealed(true)}
                  className="inline-flex min-h-[48px] cursor-pointer items-center gap-2 rounded-xl bg-[var(--color-primary)] px-6 text-sm font-semibold text-[var(--color-on-primary)] hover:opacity-95"
                >
                  <RotateCw className="h-4 w-4" aria-hidden="true" />
                  <span>{t("reveal")}</span>
                </button>
              </div>
            )}
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-[var(--color-border)] bg-[var(--color-card)] p-8 text-center text-sm text-[var(--color-muted-foreground)]">
            {t("allDone")}
          </div>
        )
      ) : null}
    </div>
  );
}
