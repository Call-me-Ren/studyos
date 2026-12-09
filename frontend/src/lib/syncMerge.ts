import type {
  AchievementState,
  AssessmentResult,
  DailyLog,
  Enrollment,
  Profile,
  RoadmapData,
  StudySession,
} from "@/types/generated";

export interface SyncRecordLike {
  id: string;
  createdAt: string;
  updatedAt: string;
  deleted?: boolean;
}

/** Merge two arrays of SyncRecords using Last-Writer-Wins on `updatedAt`, preserving tombstones. */
export function mergeSyncRecords<T extends SyncRecordLike>(local: T[], remote: T[]): T[] {
  const byId = new Map<string, T>();

  for (const item of remote) {
    byId.set(item.id, item);
  }
  for (const item of local) {
    const prev = byId.get(item.id);
    if (!prev || item.updatedAt >= prev.updatedAt) {
      byId.set(item.id, item);
    }
  }

  return [...byId.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

/** Merge two DailyLog files for the same YYYY-MM-DD date. */
export function mergeDailyLog(
  local: DailyLog | undefined,
  remote: DailyLog | undefined,
): DailyLog {
  if (!local && !remote) {
    throw new Error("mergeDailyLog requires at least one DailyLog");
  }
  if (!local) return remote as DailyLog;
  if (!remote) return local;

  const sessions = mergeSyncRecords<StudySession>(
    local.sessions ?? [],
    remote.sessions ?? [],
  );
  return {
    schemaVersion: 1,
    date: local.date || remote.date,
    sessions,
  };
}

/** Merge two RoadmapData files for the same trackId. */
export function mergeRoadmapData(
  local: RoadmapData | undefined,
  remote: RoadmapData | undefined,
): RoadmapData {
  if (!local && !remote) {
    throw new Error("mergeRoadmapData requires at least one RoadmapData");
  }
  if (!local) return remote as RoadmapData;
  if (!remote) return local;

  const milestones = mergeSyncRecords(local.milestones ?? [], remote.milestones ?? []);
  return {
    schemaVersion: 1,
    trackId: local.trackId,
    currentLevel: local.currentLevel || remote.currentLevel,
    targetLevel: local.targetLevel || remote.targetLevel,
    milestones,
  };
}

/** Merge two Profile objects (preferring non-default / latest edits). */
export function mergeProfile(
  local: Profile | undefined,
  remote: Profile | undefined,
  localUpdatedAt: string,
  remoteUpdatedAt: string,
): Profile {
  if (!local) return remote as Profile;
  if (!remote) return local;
  return localUpdatedAt >= remoteUpdatedAt ? local : remote;
}

/** Merge two Enrollment records for the same trackId. */
export function mergeEnrollment(
  local: Enrollment | undefined,
  remote: Enrollment | undefined,
): Enrollment {
  if (!local) return remote as Enrollment;
  if (!remote) return local;
  return local.updatedAt >= remote.updatedAt ? local : remote;
}

/** Merge two AssessmentResult records by `updatedAt`. */
export function mergeAssessment(
  local: AssessmentResult | undefined,
  remote: AssessmentResult | undefined,
): AssessmentResult {
  if (!local) return remote as AssessmentResult;
  if (!remote) return local;
  return local.updatedAt >= remote.updatedAt ? local : remote;
}

/** Merge two AchievementState maps, preserving the earliest unlock timestamp per badge. */
export function mergeAchievements(
  local: AchievementState | undefined,
  remote: AchievementState | undefined,
): AchievementState {
  const merged: Record<string, string> = {};
  for (const [k, v] of Object.entries(remote?.unlocked ?? {})) {
    merged[k] = v;
  }
  for (const [k, v] of Object.entries(local?.unlocked ?? {})) {
    if (!merged[k] || v < merged[k]) {
      merged[k] = v;
    }
  }
  return { schemaVersion: 1, unlocked: merged };
}

/** Build conflict-copy file path for Markdown notes edited on both devices. */
export function buildConflictCopyPath(originalPath: string, dateIso: string): string {
  const day = dateIso.slice(0, 10);
  if (originalPath.endsWith(".md")) {
    return `${originalPath.slice(0, -3)}.conflict-${day}.md`;
  }
  return `${originalPath}.conflict-${day}`;
}
