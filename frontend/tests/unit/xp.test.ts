import { describe, expect, it } from "vitest";
import { computeLevel, computeXpSummary, evaluateUnlockedBadges } from "@/lib/xp";
import type { AssessmentResult, DailyLog, RoadmapData } from "@/types/generated";

describe("XP, levels, and achievement badges", () => {
  const logs: DailyLog[] = [
    {
      schemaVersion: 1,
      date: "2026-12-09",
      sessions: [
        {
          id: "s1",
          createdAt: "2026-12-09T06:30:00",
          updatedAt: "2026-12-09T07:00:00",
          deleted: false,
          trackId: "ielts",
          startedAt: "2026-12-09T06:30:00",
          endedAt: "2026-12-09T07:00:00",
          durationMinutes: 30,
          mode: "pomodoro",
        },
        {
          id: "s2",
          createdAt: "2026-12-09T22:30:00",
          updatedAt: "2026-12-09T23:00:00",
          deleted: false,
          trackId: "python",
          startedAt: "2026-12-09T22:30:00",
          endedAt: "2026-12-09T23:00:00",
          durationMinutes: 30,
          mode: "pomodoro",
        },
      ],
    },
  ];

  const roadmaps: RoadmapData[] = [
    {
      schemaVersion: 1,
      trackId: "python",
      currentLevel: "L0+",
      targetLevel: "L4",
      milestones: [
        {
          id: "m1",
          createdAt: "2026-12-09T00:00:00Z",
          updatedAt: "2026-12-09T00:00:00Z",
          deleted: false,
          taskId: "py-w1-t1",
          status: "done",
        },
      ],
    },
  ];

  const assessments: AssessmentResult[] = [
    {
      schemaVersion: 1,
      id: "a1",
      createdAt: "2026-12-09T00:00:00Z",
      updatedAt: "2026-12-09T00:00:00Z",
      deleted: false,
      trackId: "ielts",
      kind: "placement",
      takenAt: "2026-12-09T00:00:00Z",
      score: 8,
      maxScore: 10,
      estimatedLevel: "B2",
    },
  ];

  it("computes XP and level correctly", () => {
    expect(computeLevel(0)).toBe(0);
    expect(computeLevel(50)).toBe(1);
    expect(computeLevel(200)).toBe(2);

    const summary = computeXpSummary(logs, roadmaps, 3);
    // 60 mins + 1*10 task + 3*5 streak = 85 XP -> level floor(sqrt(85/50)) = 1
    expect(summary.totalXp).toBe(85);
    expect(summary.level).toBe(1);
    expect(summary.nextLevelXp).toBe(200);
  });

  it("unlocks matching badges", () => {
    const badges = evaluateUnlockedBadges(logs, roadmaps, assessments, 3, {}, "2026-12-09T00:00:00Z");
    expect(Object.keys(badges)).toEqual(
      expect.arrayContaining([
        "first-session",
        "streak-3",
        "placement-ielts",
        "polymath",
        "early-bird",
        "night-owl",
      ]),
    );
  });
});
