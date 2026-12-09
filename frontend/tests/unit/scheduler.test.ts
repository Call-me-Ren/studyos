import { describe, expect, it } from "vitest";
import { computeTrackPace, evaluatePlacementTest, scheduleTodayTasks } from "@/lib/scheduler";
import { getAllTrackPacks, getTrackPack } from "@/lib/tracks";

describe("scheduler, placement, and pace forecast", () => {
  it("scores placement test and skips mastered prerequisite levels", () => {
    const ielts = getTrackPack("ielts");
    expect(ielts).toBeDefined();
    if (!ielts || !ielts.placementTest) return;

    const allCorrect: Record<string, number> = {};
    for (const sec of ielts.placementTest.sections) {
      for (const q of sec.questions) {
        if (typeof q.correctIndex === "number") {
          allCorrect[q.id] = q.correctIndex;
        }
      }
    }

    const res = evaluatePlacementTest(ielts, allCorrect, "6.5-7.0", "2026-12-09T08:00:00Z");
    expect(res.percent).toBe(100);
    expect(res.assessment.estimatedLevel).toBe("C1");
    const skipped = (res.calibratedRoadmap.milestones ?? []).filter((m) => m.status === "skipped");
    expect(skipped.length).toBeGreaterThan(0);
  });

  it("schedules today tasks across active tracks within budget and computes pace", () => {
    const packs = getAllTrackPacks();
    const enrollments = [
      {
        id: "e1",
        createdAt: "2026-12-09T00:00:00Z",
        updatedAt: "2026-12-09T00:00:00Z",
        trackId: "ielts",
        active: true,
        currentLevel: "B1",
        targetLevel: "6.5",
        startedAt: "2026-12-09T00:00:00Z",
      },
      {
        id: "e2",
        createdAt: "2026-12-09T00:00:00Z",
        updatedAt: "2026-12-09T00:00:00Z",
        trackId: "python",
        active: true,
        currentLevel: "L0+",
        targetLevel: "L4",
        startedAt: "2026-12-09T00:00:00Z",
      },
    ];

    const todayTasks = scheduleTodayTasks(packs, enrollments, {}, 0, 90, true);
    const tracksScheduled = new Set(todayTasks.map((t) => t.trackId));
    expect(tracksScheduled.has("ielts")).toBe(true);
    expect(tracksScheduled.has("python")).toBe(true);

    const py = getTrackPack("python")!;
    const pace = computeTrackPace(py, undefined, 70, 45, "2026-12-09");
    // 70 / 7 = 10 min/day vs 45 min/day budget -> behind
    expect(pace.paceStatus).toBe("behind");
    expect(pace.estimatedDaysRemaining).toBeGreaterThan(0);
  });
});
