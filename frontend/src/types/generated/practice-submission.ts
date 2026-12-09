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
export type Exerciseid = string;
export type Kind = "python-code" | "ielts-reading" | "ielts-writing" | "ielts-listening";
export type Submittedat = string;
export type Durationseconds = number;
export type Codeanswer = string | null;
export type Writingtext = string | null;
export type Wordcount = number | null;
export type Passedtests = number | null;
export type Totaltests = number | null;
export type Scorepercent = number | null;
export type Aifeedback = string | null;

/**
 * Saved interactive practice submission (data/practice/<track>/<id>.json).
 */
export interface PracticeSubmission {
  id: Id;
  createdAt: Createdat;
  updatedAt: Updatedat;
  deleted?: Deleted;
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  exerciseId: Exerciseid;
  kind: Kind;
  submittedAt: Submittedat;
  durationSeconds: Durationseconds;
  codeAnswer?: Codeanswer;
  writingText?: Writingtext;
  wordCount?: Wordcount;
  mcqAnswers?: Mcqanswers;
  passedTests?: Passedtests;
  totalTests?: Totaltests;
  scorePercent?: Scorepercent;
  aiFeedback?: Aifeedback;
}
export interface Mcqanswers {
  [k: string]: number;
}
