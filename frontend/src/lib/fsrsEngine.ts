import {
  createEmptyCard,
  fsrs,
  Rating,
  State,
  type Card,
  type Grade,
  type RecordLog,
} from "ts-fsrs";
import { createUlid } from "./ulid";
import type { FlashcardItem, FsrsCardState } from "@/types/generated";

export type FlashcardRating = "again" | "hard" | "good" | "easy";

const RATING_MAP: Record<FlashcardRating, Grade> = {
  again: Rating.Again,
  hard: Rating.Hard,
  good: Rating.Good,
  easy: Rating.Easy,
};

const scheduler = fsrs({ request_retention: 0.9 });

export function toTsFsrsCard(state: FsrsCardState | null | undefined, now: Date): Card {
  if (!state) return createEmptyCard(now);
  return {
    due: new Date(state.due),
    stability: state.stability,
    difficulty: state.difficulty,
    elapsed_days: state.elapsedDays,
    scheduled_days: state.scheduledDays,
    learning_steps: 0,
    reps: state.reps,
    lapses: state.lapses,
    state: (state.state ?? State.New) as State,
    last_review: state.lastReview ? new Date(state.lastReview) : undefined,
  };
}

export function fromTsFsrsCard(card: Card): FsrsCardState {
  const safeState = (card.state === 0 || card.state === 1 || card.state === 2 || card.state === 3
    ? card.state
    : 0) as 0 | 1 | 2 | 3;
  return {
    due: card.due.toISOString(),
    stability: Number(card.stability.toFixed(4)),
    difficulty: Number(card.difficulty.toFixed(4)),
    elapsedDays: Math.max(0, Math.round(card.elapsed_days)),
    scheduledDays: Math.max(0, Math.round(card.scheduled_days)),
    reps: Math.max(0, card.reps),
    lapses: Math.max(0, card.lapses),
    state: safeState,
    lastReview: card.last_review ? card.last_review.toISOString() : null,
  };
}

export function gradeFlashcard(
  item: FlashcardItem,
  rating: FlashcardRating,
  now: Date = new Date(),
): FlashcardItem {
  const card = toTsFsrsCard(item.fsrs, now);
  const outcomes: RecordLog = scheduler.repeat(card, now);
  const chosen = outcomes[RATING_MAP[rating]];
  return {
    ...item,
    updatedAt: now.toISOString(),
    fsrs: fromTsFsrsCard(chosen.card),
  };
}

export function formatIntervalShort(due: Date, now: Date): string {
  const diffMs = Math.max(0, due.getTime() - now.getTime());
  const mins = Math.round(diffMs / 60000);
  if (mins < 60) return `${Math.max(1, mins)}m`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs}h`;
  const days = Math.round(hrs / 24);
  return `${days}d`;
}

export function previewIntervals(
  item: FlashcardItem,
  now: Date = new Date(),
): Record<FlashcardRating, string> {
  const card = toTsFsrsCard(item.fsrs, now);
  const outcomes = scheduler.repeat(card, now);
  return {
    again: formatIntervalShort(outcomes[Rating.Again].card.due, now),
    hard: formatIntervalShort(outcomes[Rating.Hard].card.due, now),
    good: formatIntervalShort(outcomes[Rating.Good].card.due, now),
    easy: formatIntervalShort(outcomes[Rating.Easy].card.due, now),
  };
}

export function isCardDue(item: FlashcardItem, now: Date = new Date()): boolean {
  if (item.deleted) return false;
  if (!item.fsrs) return true;
  return new Date(item.fsrs.due).getTime() <= now.getTime();
}

export function getDueCards(cards: FlashcardItem[], now: Date = new Date()): FlashcardItem[] {
  return cards.filter((c) => isCardDue(c, now));
}

function escapeCsvCell(val: string): string {
  if (/[",\n\r]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function cardsToCsv(cards: FlashcardItem[]): string {
  const header = "front,back,example,tags";
  const rows = cards
    .filter((c) => !c.deleted)
    .map((c) =>
      [
        escapeCsvCell(c.front),
        escapeCsvCell(c.back),
        escapeCsvCell(c.example ?? ""),
        escapeCsvCell((c.tags ?? []).join(" ")),
      ].join(","),
    );
  return [header, ...rows].join("\n") + "\n";
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let cur = "";
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        cur += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cur += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      result.push(cur);
      cur = "";
    } else {
      cur += ch;
    }
  }
  result.push(cur);
  return result.map((s) => s.trim());
}

export function csvToCards(
  csvText: string,
  trackId: string,
  nowIso: string = new Date().toISOString(),
): FlashcardItem[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length === 0) return [];

  const startIdx = lines[0].toLowerCase().startsWith("front,back") ? 1 : 0;
  const items: FlashcardItem[] = [];
  for (let i = startIdx; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    if (cols.length < 2 || !cols[0] || !cols[1]) continue;
    items.push({
      id: createUlid(Date.now() + i),
      createdAt: nowIso,
      updatedAt: nowIso,
      deleted: false,
      trackId,
      front: cols[0],
      back: cols[1],
      example: cols[2] ?? "",
      tags: (cols[3] ?? "").split(/\s+/).filter(Boolean),
    });
  }
  return items;
}
