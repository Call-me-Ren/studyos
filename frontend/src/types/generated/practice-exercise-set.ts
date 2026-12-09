/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Trackid = string;
/**
 * @minItems 1
 */
export type Exercises = [PracticeExercise, ...PracticeExercise[]];
export type Schemaversion1 = 1;
export type Id = string;
export type Trackid1 = string;
export type Kind = "python-code" | "ielts-reading" | "ielts-writing" | "ielts-listening";
export type Vi = string;
export type En = string;
export type Level = string;
export type Estminutes = number;
export type Startercode = string | null;
export type Id1 = string;
export type Assertioncode = string;
export type Testcases = PythonTestCase[];
export type Passage = string | null;
export type Transcript = string | null;
export type Speechtext = string | null;
export type Wordtargetmin = number | null;
export type Writingtasktype = ("task1" | "task2") | null;
export type Id2 = string;
/**
 * @minItems 2
 */
export type Options = [string, string, ...string[]];
export type Correctindex = number;
export type Questions = PracticeQuestion[];

/**
 * Collection of interactive exercises (tracks/<slug>/exercises/*.json).
 */
export interface PracticeExerciseSet {
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  exercises: Exercises;
}
/**
 * Single interactive practice item inside a Track Pack.
 */
export interface PracticeExercise {
  schemaVersion?: Schemaversion1;
  id: Id;
  trackId: Trackid1;
  kind: Kind;
  title: Localized;
  instructions: Localized;
  level: Level;
  estMinutes: Estminutes;
  starterCode?: Startercode;
  testCases?: Testcases;
  solutionHint?: Localized | null;
  passage?: Passage;
  transcript?: Transcript;
  speechText?: Speechtext;
  wordTargetMin?: Wordtargetmin;
  writingTaskType?: Writingtasktype;
  questions?: Questions;
}
/**
 * Bilingual text pair in Vietnamese and English.
 */
export interface Localized {
  vi: Vi;
  en: En;
}
/**
 * Automated Python assertion test evaluated against learner solution.
 */
export interface PythonTestCase {
  id: Id1;
  description: Localized;
  assertionCode: Assertioncode;
}
/**
 * Multiple-choice question for IELTS Reading or Listening practice.
 */
export interface PracticeQuestion {
  id: Id2;
  prompt: Localized;
  options: Options;
  correctIndex: Correctindex;
  explanation?: Localized | null;
}
