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
export type Active = boolean;
export type Currentlevel = string;
export type Targetlevel = string;
export type Startedat = string;

/**
 * Active or paused track enrollment (data/enrollments/<track>.json).
 */
export interface Enrollment {
  id: Id;
  createdAt: Createdat;
  updatedAt: Updatedat;
  deleted?: Deleted;
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  active?: Active;
  currentLevel: Currentlevel;
  targetLevel: Targetlevel;
  startedAt: Startedat;
}
