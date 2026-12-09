/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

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
export type Schemaversion = 1;
export type Trackid = string;
export type Kind = "placement" | "mock" | "checkpoint";
export type Takenat = string;
export type Score = number;
export type Maxscore = number;
export type Estimatedlevel = string;
export type Summary = string;

/**
 * Placement, checkpoint, or mock test result (data/assessments/<track>/...).
 */
export interface AssessmentResult {
  id: Id;
  createdAt: Createdat;
  updatedAt: Updatedat;
  deleted?: Deleted;
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  kind?: Kind;
  takenAt: Takenat;
  score: Score;
  maxScore: Maxscore;
  estimatedLevel: Estimatedlevel;
  skillBreakdown?: Skillbreakdown;
  summary?: Summary;
}
export interface Skillbreakdown {
  [k: string]: number;
}
