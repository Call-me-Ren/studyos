import { describe, expect, it } from "vitest";
import {
  buildConflictCopyPath,
  mergeAchievements,
  mergeDailyLog,
  mergeSyncRecords,
} from "@/lib/syncMerge";

describe("syncMerge LWW & union rules", () => {
  it("merges records by latest updatedAt and preserves tombstones", () => {
    const local = [
      { id: "1", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-02T00:00:00Z", deleted: true },
      { id: "2", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z", deleted: false },
    ];
    const remote = [
      { id: "1", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-01T00:00:00Z", deleted: false },
      { id: "2", createdAt: "2026-12-01T00:00:00Z", updatedAt: "2026-12-03T00:00:00Z", deleted: false },
      { id: "3", createdAt: "2026-12-03T00:00:00Z", updatedAt: "2026-12-03T00:00:00Z", deleted: false },
    ];

    const merged = mergeSyncRecords(local, remote);
    expect(merged).toHaveLength(3);
    expect(merged.find((m) => m.id === "1")?.deleted).toBe(true);
    expect(merged.find((m) => m.id === "2")?.updatedAt).toBe("2026-12-03T00:00:00Z");
  });

  it("unions DailyLog sessions and keeps earliest badge unlock timestamps", () => {
    const mergedLog = mergeDailyLog(
      {
        schemaVersion: 1,
        date: "2026-12-09",
        sessions: [
          {
            id: "a",
            createdAt: "2026-12-09T01:00:00Z",
            updatedAt: "2026-12-09T01:00:00Z",
            trackId: "ielts",
            startedAt: "2026-12-09T01:00:00Z",
            endedAt: "2026-12-09T01:25:00Z",
            durationMinutes: 25,
          },
        ],
      },
      {
        schemaVersion: 1,
        date: "2026-12-09",
        sessions: [
          {
            id: "b",
            createdAt: "2026-12-09T02:00:00Z",
            updatedAt: "2026-12-09T02:00:00Z",
            trackId: "python",
            startedAt: "2026-12-09T02:00:00Z",
            endedAt: "2026-12-09T02:30:00Z",
            durationMinutes: 30,
          },
        ],
      },
    );
    expect(mergedLog.sessions).toHaveLength(2);

    const ach = mergeAchievements(
      { schemaVersion: 1, unlocked: { "first-session": "2026-12-09T05:00:00Z" } },
      { schemaVersion: 1, unlocked: { "first-session": "2026-12-08T05:00:00Z", "streak-3": "2026-12-09T06:00:00Z" } },
    );
    expect(ach.unlocked?.["first-session"]).toBe("2026-12-08T05:00:00Z");
    expect(ach.unlocked?.["streak-3"]).toBe("2026-12-09T06:00:00Z");
    expect(buildConflictCopyPath("notes/python/loops.md", "2026-12-09T00:00:00Z")).toBe(
      "notes/python/loops.conflict-2026-12-09.md",
    );
  });
});
