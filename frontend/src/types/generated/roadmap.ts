/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Trackid = string;
export type Currentlevel = string;
export type Targetlevel = string;
/**
 * ULID or stable unique record identifier
 */
export type Id = string;
/**
 * ISO 8601 UTC timestamp
 */
export type Createdat = string;
/**
 * ISO 8601 UTC timestamp
 */
export type Updatedat = string;
export type Deleted = boolean;
export type Taskid = string;
export type Status = "pending" | "in_progress" | "done" | "skipped";
export type Completedat = string | null;
export type Evidenceref = string | null;
export type Milestones = MilestoneState[];

/**
 * Personalised track roadmap state (data/roadmaps/<track>.json).
 */
export interface RoadmapData {
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  currentLevel: Currentlevel;
  targetLevel: Targetlevel;
  milestones?: Milestones;
}
/**
 * Learner progress for a single roadmap task.
 */
export interface MilestoneState {
  id: Id;
  createdAt: Createdat;
  updatedAt: Updatedat;
  deleted?: Deleted;
  taskId: Taskid;
  status?: Status;
  completedAt?: Completedat;
  evidenceRef?: Evidenceref;
}
