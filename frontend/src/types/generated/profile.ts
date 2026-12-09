/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Displayname = string;
export type Locale = "vi" | "en";
export type Theme = "light" | "dark" | "system";
export type Dailyminutes = number;
export type Adaptivemode = boolean;
export type Timezone = string;
export type Daycutoffhour = number;
export type Pomodorominutes = number;
export type Breakminutes = number;

/**
 * Learner profile and preferences (data/profile.json).
 */
export interface Profile {
  schemaVersion?: Schemaversion;
  displayName?: Displayname;
  locale?: Locale;
  theme?: Theme;
  dailyMinutes?: Dailyminutes;
  adaptiveMode?: Adaptivemode;
  timezone?: Timezone;
  dayCutoffHour?: Daycutoffhour;
  pomodoroMinutes?: Pomodorominutes;
  breakMinutes?: Breakminutes;
}
