import { getStudyDate } from "./dates";
import { db, exportLocalSnapshot, getSetting, setSetting } from "./db";
import { syncWithGitHub, type SyncResult } from "./githubSync";
import { buildCalibratedRoadmap } from "./scheduler";
import { computeStreak } from "./streak";
import { getAllTrackPacks, getTrackPack } from "./tracks";
import { createUlid } from "./ulid";
import { evaluateUnlockedBadges } from "./xp";
import type {
  AssessmentResult,
  DailyLog,
  Enrollment,
  MilestoneState,
  Profile,
  RoadmapData,
  StudySession,
} from "@/types/generated";

export const DEFAULT_PROFILE: Profile = {
  schemaVersion: 1,
  displayName: "Cuong",
  locale: "vi",
  theme: "light",
  dailyMinutes: 90,
  adaptiveMode: true,
  timezone: "Asia/Ho_Chi_Minh",
  dayCutoffHour: 4,
  pomodoroMinutes: 25,
  breakMinutes: 5,
};

export async function initializeDefaultsIfNeeded(
  overrides: Partial<Profile> = {},
  selectedTrackIds: string[] = ["ielts", "python"],
): Promise<void> {
  if (!db) return;
  const now = new Date().toISOString();
  const profile: Profile = { ...DEFAULT_PROFILE, ...overrides };
  await db.profiles.put({ key: "me", ...profile, updatedAt: now });

  const packs = getAllTrackPacks();
  for (const pack of packs) {
    const isActive = selectedTrackIds.includes(pack.track.id);
    const existingEnr = await db.enrollments.get(pack.track.id);
    if (!existingEnr) {
      const enr: Enrollment = {
        schemaVersion: 1,
        id: createUlid(),
        createdAt: now,
        updatedAt: now,
        deleted: false,
        trackId: pack.track.id,
        active: isActive,
        currentLevel: pack.track.levels[0] ?? "L0",
        targetLevel: pack.track.levels[pack.track.levels.length - 1] ?? "L4",
        startedAt: now,
      };
      await db.enrollments.put(enr);
    } else {
      await db.enrollments.put({ ...existingEnr, active: isActive, updatedAt: now });
    }

    const existingRm = await db.roadmaps.get(pack.track.id);
    if (!existingRm && pack.roadmapTemplate) {
      const rm = buildCalibratedRoadmap(
        pack.track,
        pack.roadmapTemplate,
        pack.track.levels[0] ?? "L0",
        pack.track.levels[pack.track.levels.length - 1] ?? "L4",
        null,
        null,
        now,
      );
      await db.roadmaps.put(rm);
    }
  }

  await setSetting("onboarded", "true");
}

export async function saveProfileUpdate(patch: Partial<Profile>): Promise<void> {
  if (!db) return;
  const current = await db.profiles.get("me");
  const base: Profile = current
    ? {
        schemaVersion: 1,
        displayName: current.displayName ?? DEFAULT_PROFILE.displayName,
        locale: current.locale ?? DEFAULT_PROFILE.locale,
        theme: current.theme ?? DEFAULT_PROFILE.theme,
        dailyMinutes: current.dailyMinutes ?? DEFAULT_PROFILE.dailyMinutes,
        adaptiveMode: current.adaptiveMode ?? DEFAULT_PROFILE.adaptiveMode,
        timezone: current.timezone ?? DEFAULT_PROFILE.timezone,
        dayCutoffHour: current.dayCutoffHour ?? DEFAULT_PROFILE.dayCutoffHour,
        pomodoroMinutes: current.pomodoroMinutes ?? DEFAULT_PROFILE.pomodoroMinutes,
        breakMinutes: current.breakMinutes ?? DEFAULT_PROFILE.breakMinutes,
      }
    : DEFAULT_PROFILE;

  await db.profiles.put({
    key: "me",
    ...base,
    ...patch,
    updatedAt: new Date().toISOString(),
  });
}

export async function refreshUnlockedBadges(profile: Profile): Promise<void> {
  if (!db) return;
  const [logs, roadmaps, assessments, achRow] = await Promise.all([
    db.dailyLogs.toArray(),
    db.roadmaps.toArray(),
    db.assessments.toArray(),
    db.achievements.get("me"),
  ]);
  const activeDates = logs
    .filter((l) => (l.sessions ?? []).some((s) => !s.deleted))
    .map((l) => l.date);
  const today = getStudyDate(new Date(), profile.timezone, profile.dayCutoffHour);
  const streak = computeStreak(activeDates, today);
  const unlocked = evaluateUnlockedBadges(
    logs,
    roadmaps,
    assessments.map((a) => a.data),
    streak.longestStreak,
    achRow?.unlocked ?? {},
  );
  await db.achievements.put({ key: "me", schemaVersion: 1, unlocked });
}

export async function logStudySession(input: {
  trackId: string;
  taskId?: string | null;
  skill?: string | null;
  durationMinutes: number;
  mode: "pomodoro" | "free" | "practice";
  notes?: string;
  profile: Profile;
}): Promise<void> {
  if (!db) return;
  const now = new Date();
  const endedAt = now.toISOString();
  const startedAt = new Date(now.getTime() - input.durationMinutes * 60000).toISOString();
  const studyDate = getStudyDate(now, input.profile.timezone, input.profile.dayCutoffHour);

  const session: StudySession = {
    id: createUlid(),
    createdAt: endedAt,
    updatedAt: endedAt,
    deleted: false,
    trackId: input.trackId,
    taskId: input.taskId ?? null,
    skill: input.skill ?? null,
    startedAt,
    endedAt,
    durationMinutes: Math.max(1, Math.round(input.durationMinutes)),
    mode: input.mode,
    notes: input.notes ?? "",
  };

  const existing = await db.dailyLogs.get(studyDate);
  const nextLog: DailyLog = {
    schemaVersion: 1,
    date: studyDate,
    sessions: [...(existing?.sessions ?? []), session],
  };
  await db.dailyLogs.put(nextLog);
  await refreshUnlockedBadges(input.profile);
}

export async function updateMilestoneStatus(
  trackId: string,
  taskId: string,
  status: "pending" | "in_progress" | "done" | "skipped",
  profile: Profile,
): Promise<void> {
  if (!db) return;
  const nowIso = new Date().toISOString();
  const pack = getTrackPack(trackId);
  let rm = await db.roadmaps.get(trackId);
  if (!rm && pack) {
    rm = buildCalibratedRoadmap(
      pack.track,
      pack.roadmapTemplate,
      pack.track.levels[0] ?? "L0",
      pack.track.levels[pack.track.levels.length - 1] ?? "L4",
      null,
      null,
      nowIso,
    );
  }
  if (!rm) return;

  const milestones = [...(rm.milestones ?? [])];
  const idx = milestones.findIndex((m) => m.taskId === taskId && !m.deleted);
  const updated: MilestoneState = {
    id: idx >= 0 ? milestones[idx].id : createUlid(),
    createdAt: idx >= 0 ? milestones[idx].createdAt : nowIso,
    updatedAt: nowIso,
    deleted: false,
    taskId,
    status,
    completedAt: status === "done" ? nowIso : null,
    evidenceRef: idx >= 0 ? (milestones[idx].evidenceRef ?? null) : null,
  };
  if (idx >= 0) milestones[idx] = updated;
  else milestones.push(updated);

  const nextRm: RoadmapData = { ...rm, milestones };
  await db.roadmaps.put(nextRm);
  await refreshUnlockedBadges(profile);
}

export async function savePlacementOutcome(
  assessment: AssessmentResult,
  calibratedRoadmap: RoadmapData,
  profile: Profile,
): Promise<void> {
  if (!db) return;
  const path = `assessments/${assessment.trackId}/${assessment.takenAt.slice(0, 10)}-placement.json`;
  await db.assessments.put({ path, data: assessment });
  await db.roadmaps.put(calibratedRoadmap);

  const enr = await db.enrollments.get(assessment.trackId);
  if (enr) {
    await db.enrollments.put({
      ...enr,
      currentLevel: assessment.estimatedLevel,
      updatedAt: new Date().toISOString(),
    });
  }
  await refreshUnlockedBadges(profile);
}

export async function runCloudSync(): Promise<SyncResult> {
  const [owner, repo, branch, token] = await Promise.all([
    getSetting("syncOwner"),
    getSetting("syncRepo"),
    getSetting("syncBranch"),
    getSetting("syncToken"),
  ]);
  if (!owner || !repo || !token) {
    throw new Error("Missing GitHub sync credentials in Settings.");
  }
  const snap = await exportLocalSnapshot();
  const result = await syncWithGitHub(
    { owner, repo, branch: branch || "main", token },
    snap,
  );
  const { applyLocalSnapshot } = await import("./db");
  await applyLocalSnapshot(result.merged);
  await setSetting("lastSyncAt", new Date().toISOString());
  return result;
}
