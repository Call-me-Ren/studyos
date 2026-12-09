import { describe, expect, it } from "vitest";
import { computeStreak } from "@/lib/streak";

describe("computeStreak with weekly freeze", () => {
  it("counts consecutive days and returns 0 on empty input", () => {
    expect(computeStreak([], "2026-12-09").currentStreak).toBe(0);
    const res = computeStreak(["2026-12-07", "2026-12-08", "2026-12-09"], "2026-12-09");
    expect(res.currentStreak).toBe(3);
    expect(res.longestStreak).toBe(3);
    expect(res.freezeAvailableThisWeek).toBe(true);
  });

  it("uses 1 weekly freeze to preserve streak across a single missed day", () => {
    // 2026-12-07 (Mon), missed 12-08 (Tue), studied 12-09 (Wed)
    const res = computeStreak(["2026-12-07", "2026-12-09"], "2026-12-09");
    expect(res.currentStreak).toBe(2);
    expect(res.frozenDates).toEqual(["2026-12-08"]);
    expect(res.freezeAvailableThisWeek).toBe(false);
  });

  it("breaks streak if two misses occur in the same ISO week", () => {
    // Missed 12-08 AND 12-10 in W50
    const res = computeStreak(["2026-12-07", "2026-12-09", "2026-12-11"], "2026-12-11");
    expect(res.currentStreak).toBe(1);
    expect(res.longestStreak).toBe(2);
  });
});
