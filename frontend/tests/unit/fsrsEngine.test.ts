import { describe, expect, it } from "vitest";
import {
  cardsToCsv,
  csvToCards,
  getDueCards,
  gradeFlashcard,
  previewIntervals,
} from "@/lib/fsrsEngine";
import type { FlashcardItem } from "@/types/generated";

describe("FSRS engine & CSV import/export", () => {
  const sampleCard: FlashcardItem = {
    id: "c1",
    createdAt: "2026-12-09T00:00:00Z",
    updatedAt: "2026-12-09T00:00:00Z",
    deleted: false,
    trackId: "ielts",
    front: "ubiquitous",
    back: "present everywhere",
    example: "Smartphones are ubiquitous.",
    tags: ["awl"],
  };

  it("schedules next due date on Good rating and excludes card until due", () => {
    const now = new Date("2026-12-09T08:00:00Z");
    expect(getDueCards([sampleCard], now)).toHaveLength(1);

    const previews = previewIntervals(sampleCard, now);
    expect(previews.again).toMatch(/^\d+[mhd]$/);
    expect(previews.easy).toMatch(/^\d+[mhd]$/);

    const updated = gradeFlashcard(sampleCard, "easy", now);
    expect(updated.fsrs?.reps).toBe(1);
    expect(getDueCards([updated], now)).toHaveLength(0);

    const farFuture = new Date("2027-01-01T00:00:00Z");
    expect(getDueCards([updated], farFuture)).toHaveLength(1);
  });

  it("round-trips cards through CSV", () => {
    const csv = cardsToCsv([sampleCard]);
    const parsed = csvToCards(csv, "ielts", "2026-12-09T00:00:00Z");
    expect(parsed).toHaveLength(1);
    expect(parsed[0].front).toBe("ubiquitous");
    expect(parsed[0].back).toBe("present everywhere");
    expect(parsed[0].tags).toEqual(["awl"]);
  });
});
