import { describe, expect, it } from "vitest";
import { addDays, buildHeatmapCells, diffDays, getIsoWeekKey, getStudyDate } from "@/lib/dates";

describe("dates & 04:00 cutoff", () => {
  it("treats 02:30 AM Asia/Ho_Chi_Minh as previous study day", () => {
    // 2026-12-09 02:30 +07:00 == 2026-12-08T19:30:00Z
    expect(getStudyDate("2026-12-08T19:30:00Z", "Asia/Ho_Chi_Minh", 4)).toBe("2026-12-08");
    // 2026-12-09 04:05 +07:00 == 2026-12-08T21:05:00Z
    expect(getStudyDate("2026-12-08T21:05:00Z", "Asia/Ho_Chi_Minh", 4)).toBe("2026-12-09");
  });

  it("computes addDays, diffDays, ISO week keys, and heatmap levels", () => {
    expect(addDays("2026-12-09", 3)).toBe("2026-12-12");
    expect(diffDays("2026-12-01", "2026-12-09")).toBe(8);
    expect(getIsoWeekKey("2026-12-09")).toBe("2026-W50");

    const cells = buildHeatmapCells(
      { "2026-12-09": 95, "2026-12-08": 50, "2026-12-07": 25, "2026-12-06": 10 },
      "2026-12-09",
      1,
    );
    expect(cells).toHaveLength(7);
    expect(cells.map((c) => c.level)).toEqual([0, 0, 0, 1, 2, 3, 4]);
  });
});
