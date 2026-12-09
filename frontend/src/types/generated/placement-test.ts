/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Trackid = string;
export type Vi = string;
export type En = string;
export type Estimatedminutes = number;
/**
 * @minItems 1
 */
export type Sections = [PlacementSection, ...PlacementSection[]];
export type Id = string;
/**
 * @minItems 1
 */
export type Questions = [PlacementQuestion, ...PlacementQuestion[]];
export type Id1 = string;
export type Type = "mcq" | "predict-output" | "short-answer" | "self-rating";
export type Skill = string;
export type Level = string;
export type Codesnippet = string | null;
export type Passage = string | null;
export type Options = string[];
export type Correctindex = number | null;
export type Points = number;
/**
 * @minItems 1
 */
export type Scoringrules = [PlacementBandRule, ...PlacementBandRule[]];
export type Minpercent = number;
export type Level1 = string;
export type Skipmaxlevel = string | null;

/**
 * Placement test definition (tracks/<slug>/placement/test.json).
 */
export interface PlacementTest {
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  title: Localized;
  description: Localized;
  estimatedMinutes: Estimatedminutes;
  sections: Sections;
  scoringRules: Scoringrules;
}
/**
 * Bilingual text pair in Vietnamese and English.
 */
export interface Localized {
  vi: Vi;
  en: En;
}
/**
 * Section grouping diagnostic questions by skill or stage.
 */
export interface PlacementSection {
  id: Id;
  title: Localized;
  instructions: Localized;
  questions: Questions;
}
/**
 * Single diagnostic item inside a placement test.
 */
export interface PlacementQuestion {
  id: Id1;
  type?: Type;
  skill: Skill;
  level: Level;
  prompt: Localized;
  codeSnippet?: Codesnippet;
  passage?: Passage;
  options?: Options;
  correctIndex?: Correctindex;
  explanation?: Localized | null;
  points?: Points;
}
/**
 * Maps a percentage score threshold (0-100) to an estimated level and weeks to skip.
 */
export interface PlacementBandRule {
  minPercent: Minpercent;
  level: Level1;
  skipMaxLevel?: Skipmaxlevel;
  recommendation: Localized;
}
