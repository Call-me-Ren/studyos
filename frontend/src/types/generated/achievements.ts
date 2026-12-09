/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;

/**
 * Unlocked achievement badges (data/achievements.json).
 */
export interface AchievementState {
  schemaVersion?: Schemaversion;
  unlocked?: Unlocked;
}
export interface Unlocked {
  [k: string]: string;
}
