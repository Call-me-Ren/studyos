import { addDays } from "./dates";
import type { TrackPack } from "./tracks";
import { createUlid } from "./ulid";
import type {
  AssessmentResult,
  Enrollment,
  MilestoneState,
  PlacementBandRule,
  RoadmapData,
  RoadmapTaskTemplate,
  RoadmapTemplate,
  Track,
} from "@/types/generated";

export interface PlacementEvaluation {
  assessment: AssessmentResult;
  percent: number;
  matchedRule: PlacementBandRule;
  calibratedRoadmap: RoadmapData;
}

export interface ScheduledTodayTask {
  trackId: string;
  task: RoadmapTaskTemplate;
  status: "pending" | "in_progress";
  week: number;
}

export interface TrackPaceSummary {
  trackId: string;
  totalTasks: number;
  doneOrSkippedTasks: number;
  doneTasks: number;
  percentComplete: number;
  remainingMinutes: number;
  paceStatus: "ahead" | "on_track" | "behind";
  projectedCompletionDate: string;
  estimatedDaysRemaining: number;
}

/** Score a placement test submission and calibrate the track's roadmap milestones. */
export function evaluatePlacementTest(
  pack: TrackPack,
  answers: Record<string, number>,
  targetLevel: string,
  nowIso: string = new Date().toISOString(),
): PlacementEvaluation {
  const test = pack.placementTest;
  if (!test) {
    throw new Error(`Track ${pack.track.id} has no placement test.`);
  }

  let score = 0;
  let maxScore = 0;
  const skillEarned: Record<string, number> = {};
  const skillMax: Record<string, number> = {};

  for (const section of test.sections) {
    for (const q of section.questions) {
      const pts = q.points ?? 1;
      maxScore += pts;
      skillMax[q.skill] = (skillMax[q.skill] ?? 0) + pts;

      if (q.correctIndex !== undefined && q.correctIndex !== null && answers[q.id] === q.correctIndex) {
        score += pts;
        skillEarned[q.skill] = (skillEarned[q.skill] ?? 0) + pts;
      }
    }
  }

  const percent = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const sortedRules = [...test.scoringRules].sort((a, b) => b.minPercent - a.minPercent);
  const matchedRule = sortedRules.find((r) => percent >= r.minPercent) ?? test.scoringRules[0];

  const skillBreakdown: Record<string, number> = {};
  for (const [skill, max] of Object.entries(skillMax)) {
    const earned = skillEarned[skill] ?? 0;
    skillBreakdown[skill] = max > 0 ? Math.round((earned / max) * 100) : 0;
  }

  const assessmentId = createUlid();
  const assessment: AssessmentResult = {
    schemaVersion: 1,
    id: assessmentId,
    createdAt: nowIso,
    updatedAt: nowIso,
    deleted: false,
    trackId: pack.track.id,
    kind: "placement",
    takenAt: nowIso,
    score,
    maxScore,
    estimatedLevel: matchedRule.level,
    skillBreakdown,
    summary: matchedRule.recommendation.en,
  };

  const calibratedRoadmap = buildCalibratedRoadmap(
    pack.track,
    pack.roadmapTemplate,
    matchedRule.level,
    targetLevel,
    matchedRule.skipMaxLevel ?? null,
    `assessments/${pack.track.id}/${nowIso.slice(0, 10)}-placement.json`,
    nowIso,
  );

  return {
    assessment,
    percent,
    matchedRule,
    calibratedRoadmap,
  };
}

/** Build or calibrate a RoadmapData object from a template and placement skip threshold. */
export function buildCalibratedRoadmap(
  track: Track,
  template: RoadmapTemplate | null,
  currentLevel: string,
  targetLevel: string,
  skipMaxLevel: string | null,
  evidenceRef: string | null,
  nowIso: string = new Date().toISOString(),
  existing?: RoadmapData,
): RoadmapData {
  const existingMap = new Map<string, MilestoneState>();
  for (const m of existing?.milestones ?? []) {
    if (!m.deleted) existingMap.set(m.taskId, m);
  }

  const skipIdx = skipMaxLevel ? track.levels.indexOf(skipMaxLevel) : -1;
  const milestones: MilestoneState[] = [];
  let markedFirstActive = false;

  for (const phase of template?.phases ?? []) {
    for (const week of phase.weeks) {
      for (const task of week.tasks) {
        const prev = existingMap.get(task.id);
        if (prev && prev.status === "done") {
          milestones.push(prev);
          continue;
        }
        const taskLevelIdx = track.levels.indexOf(task.level);
        const shouldSkip = skipIdx >= 0 && taskLevelIdx >= 0 && taskLevelIdx <= skipIdx;

        let status: "pending" | "in_progress" | "done" | "skipped" = shouldSkip ? "skipped" : "pending";
        if (!shouldSkip && !markedFirstActive) {
          status = "in_progress";
          markedFirstActive = true;
        }

        milestones.push({
          id: prev?.id ?? createUlid(),
          createdAt: prev?.createdAt ?? nowIso,
          updatedAt: nowIso,
          deleted: false,
          taskId: task.id,
          status,
          completedAt: prev?.completedAt ?? null,
          evidenceRef: shouldSkip ? evidenceRef : (prev?.evidenceRef ?? null),
        });
      }
    }
  }

  return {
    schemaVersion: 1,
    trackId: track.id,
    currentLevel,
    targetLevel,
    milestones,
  };
}

/** Schedule today's pending/in-progress tasks across active enrollments within daily budget. */
export function scheduleTodayTasks(
  packs: TrackPack[],
  enrollments: Enrollment[],
  roadmaps: Record<string, RoadmapData | undefined>,
  todayMinutesLogged: number,
  dailyBudgetMinutes: number,
  adaptiveMode: boolean,
): ScheduledTodayTask[] {
  const activeTrackIds = new Set(
    enrollments.filter((e) => !e.deleted && e.active !== false).map((e) => e.trackId),
  );
  const candidatesByTrack: Record<string, ScheduledTodayTask[]> = {};

  for (const pack of packs) {
    if (!activeTrackIds.has(pack.track.id) || !pack.roadmapTemplate) continue;
    const rm = roadmaps[pack.track.id];
    const stateMap = new Map<string, MilestoneState>();
    for (const m of rm?.milestones ?? []) {
      if (!m.deleted) stateMap.set(m.taskId, m);
    }

    const list: ScheduledTodayTask[] = [];
    for (const phase of pack.roadmapTemplate.phases) {
      for (const week of phase.weeks) {
        for (const task of week.tasks) {
          const st = stateMap.get(task.id)?.status ?? "pending";
          if (st === "pending" || st === "in_progress") {
            list.push({
              trackId: pack.track.id,
              task,
              status: st,
              week: week.week,
            });
          }
        }
      }
    }
    if (list.length > 0) {
      candidatesByTrack[pack.track.id] = list;
    }
  }

  const remainingBudget = Math.max(
    adaptiveMode ? 25 : 0,
    dailyBudgetMinutes - todayMinutesLogged,
  );
  const selected: ScheduledTodayTask[] = [];
  let allocated = 0;

  // Round-robin across active tracks so every active subject gets fair daily progress.
  const queues = Object.values(candidatesByTrack);
  let idx = 0;
  while (queues.some((q) => idx < q.length)) {
    let addedInRound = false;
    for (const q of queues) {
      if (idx >= q.length) continue;
      const item = q[idx];
      if (selected.length === 0 || allocated + item.task.estMinutes <= remainingBudget + 15) {
        selected.push(item);
        allocated += item.task.estMinutes;
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
    idx += 1;
    if (selected.length >= 6) break;
  }

  return selected;
}

/** Compute honest pace & projected completion date for a track. */
export function computeTrackPace(
  pack: TrackPack,
  roadmap: RoadmapData | undefined,
  recent7DayTrackMinutes: number,
  allocatedDailyTrackMinutes: number,
  todayStudyDate: string,
): TrackPaceSummary {
  const stateMap = new Map<string, MilestoneState>();
  for (const m of roadmap?.milestones ?? []) {
    if (!m.deleted) stateMap.set(m.taskId, m);
  }

  let totalTasks = 0;
  let doneTasks = 0;
  let doneOrSkippedTasks = 0;
  let remainingMinutes = 0;

  for (const phase of pack.roadmapTemplate?.phases ?? []) {
    for (const week of phase.weeks) {
      for (const task of week.tasks) {
        totalTasks += 1;
        const st = stateMap.get(task.id)?.status ?? "pending";
        if (st === "done") {
          doneTasks += 1;
          doneOrSkippedTasks += 1;
        } else if (st === "skipped") {
          doneOrSkippedTasks += 1;
        } else {
          remainingMinutes += task.estMinutes;
        }
      }
    }
  }

  const percentComplete =
    totalTasks > 0 ? Math.round((doneOrSkippedTasks / totalTasks) * 100) : 0;

  const actualDailyAvg = recent7DayTrackMinutes / 7;
  const effectiveDailyRate =
    actualDailyAvg > 0 ? actualDailyAvg : Math.max(15, allocatedDailyTrackMinutes);

  const estimatedDaysRemaining =
    remainingMinutes <= 0 ? 0 : Math.ceil(remainingMinutes / effectiveDailyRate);
  const projectedCompletionDate = addDays(todayStudyDate, estimatedDaysRemaining);

  let paceStatus: "ahead" | "on_track" | "behind" = "on_track";
  if (recent7DayTrackMinutes > 0) {
    const ratio = actualDailyAvg / Math.max(15, allocatedDailyTrackMinutes);
    if (ratio >= 1.15) paceStatus = "ahead";
    else if (ratio < 0.75) paceStatus = "behind";
  }

  return {
    trackId: pack.track.id,
    totalTasks,
    doneOrSkippedTasks,
    doneTasks,
    percentComplete,
    remainingMinutes,
    paceStatus,
    projectedCompletionDate,
    estimatedDaysRemaining,
  };
}
