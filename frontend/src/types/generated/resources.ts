/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Trackid = string;
export type Id = string;
export type Vi = string;
export type En = string;
export type Type = "website" | "book" | "video" | "course" | "app" | "docs";
export type Url = string;
export type Level = string;
export type Free = boolean;
export type Language = "en" | "vi" | "bilingual";
export type Skills = string[];
export type Resources = ResourceItem[];

/**
 * Curated resource catalog for a track (tracks/<slug>/resources.json).
 */
export interface ResourceList {
  schemaVersion?: Schemaversion;
  trackId: Trackid;
  resources?: Resources;
}
/**
 * A single curated external learning resource.
 */
export interface ResourceItem {
  id: Id;
  title: Localized;
  type: Type;
  url: Url;
  level: Level;
  free: Free;
  language: Language;
  skills?: Skills;
  notes?: Localized | null;
}
/**
 * Bilingual text pair in Vietnamese and English.
 */
export interface Localized {
  vi: Vi;
  en: En;
}
