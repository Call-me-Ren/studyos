/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Date = string;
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
export type Trackid = string;
export type Taskid = string | null;
export type Skill = string | null;
export type Startedat = string;
export type Endedat = string;
export type Durationminutes = number;
export type Mode = "pomodoro" | "free" | "practice";
export type Notes = string;
export type Sessions = StudySession[];

/**
 * Daily study log file (data/logs/YYYY/MM/YYYY-MM-DD.json).
 */
export interface DailyLog {
  schemaVersion?: Schemaversion;
  date: Date;
  sessions?: Sessions;
}
/**
 * Single logged focus/study session.
 */
export interface StudySession {
  id: Id;
  createdAt: Createdat;
  updatedAt: Updatedat;
  deleted?: Deleted;
  trackId: Trackid;
  taskId?: Taskid;
  skill?: Skill;
  startedAt: Startedat;
  endedAt: Endedat;
  durationMinutes: Durationminutes;
  mode?: Mode;
  notes?: Notes;
}
