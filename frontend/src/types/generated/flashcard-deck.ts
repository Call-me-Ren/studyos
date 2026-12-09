/* eslint-disable */
/* AUTO-GENERATED from schemas/*.schema.json — DO NOT EDIT */

export type Schemaversion = 1;
export type Deckid = string;
export type Trackid = string;
export type Vi = string;
export type En = string;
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
export type Trackid1 = string;
export type Front = string;
export type Back = string;
export type Example = string;
export type Tags = string[];
export type Due = string;
export type Stability = number;
export type Difficulty = number;
export type Elapseddays = number;
export type Scheduleddays = number;
export type Reps = number;
export type Lapses = number;
export type State = 0 | 1 | 2 | 3;
export type Lastreview = string | null;
export type Cards = FlashcardItem[];

/**
 * Flashcard deck file (data/flashcards/<deck>.json).
 */
export interface FlashcardDeck {
  schemaVersion?: Schemaversion;
  deckId: Deckid;
  trackId: Trackid;
  title: Localized;
  cards?: Cards;
}
/**
 * Bilingual text pair in Vietnamese and English.
 */
export interface Localized {
  vi: Vi;
  en: En;
}
/**
 * Individual flashcard inside a deck.
 */
export interface FlashcardItem {
  id: Id;
  createdAt: Createdat;
  updatedAt: Updatedat;
  deleted?: Deleted;
  trackId: Trackid1;
  front: Front;
  back: Back;
  example?: Example;
  tags?: Tags;
  fsrs?: FsrsCardState | null;
}
/**
 * Persisted FSRS scheduling state compatible with ts-fsrs.
 */
export interface FsrsCardState {
  due: Due;
  stability: Stability;
  difficulty: Difficulty;
  elapsedDays: Elapseddays;
  scheduledDays: Scheduleddays;
  reps: Reps;
  lapses: Lapses;
  state?: State;
  lastReview?: Lastreview;
}
