/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Id = string;
export type Vi = string;
export type En = string;
export type Color = string;
export type Icon = string;
/**
 * @minItems 1
 */
export type Skills = [string, ...string[]];
/**
 * @minItems 1
 */
export type Levels = [string, ...string[]];
export type Modules = string[];

/**
 * Track Pack manifest (tracks/<slug>/track.json).
 */
export interface Track {
  schemaVersion?: Schemaversion;
  id: Id;
  name: Localized;
  description: Localized;
  color: Color;
  icon: Icon;
  skills: Skills;
  levels: Levels;
  modules?: Modules;
}
/**
 * Bilingual text pair in Vietnamese and English.
 */
export interface Localized {
  vi: Vi;
  en: En;
}
