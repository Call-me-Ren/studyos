/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Trackid = string;
/**
 * @minItems 1
 */
export type Phases = [RoadmapPhaseTemplate, ...RoadmapPhaseTemplate[]];
export type Id = string;
export type Vi = string;
export type En = string;
/**
 * @minItems 1
 */
export type Weeks = [RoadmapWeekTemplate, ...RoadmapWeekTemplate[]];
export type Week = number;
/**
 * @minItems 1
 */
export type Tasks = [RoadmapTaskTemplate, ...RoadmapTaskTemplate[]];
export type Id1 = string;
export type Skill = string;
export type Level = string;
export type Estminutes = number;
export type Exercisetype =
  | (
      | "mcq"
      | "fill-blank"
      | "short-answer"
      | "predict-output"
      | "essay"
      | "code"
      | "audio-response"
      | "timed-reading"
      | "listening"
      | "flashcard"
    )
  | null;
export type Resourcerefs = string[];

/**
 * Public roadmap template (tracks/<slug>/roadmap.template.json).
 */
export interface RoadmapTemplate {
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  phases: Phases;
}
/**
 * Template phase inside a track roadmap.
 */
export interface RoadmapPhaseTemplate {
  id: Id;
  title: Localized;
  weeks: Weeks;
}
/**
 * Bilingual text pair in Vietnamese and English.
 */
export interface Localized {
  vi: Vi;
  en: En;
}
/**
 * Template week inside a roadmap phase.
 */
export interface RoadmapWeekTemplate {
  week: Week;
  title: Localized;
  tasks: Tasks;
}
/**
 * Template task inside a roadmap week.
 */
export interface RoadmapTaskTemplate {
  id: Id1;
  title: Localized;
  skill: Skill;
  level: Level;
  estMinutes: Estminutes;
  exerciseType?: Exercisetype;
  resourceRefs?: Resourcerefs;
}
