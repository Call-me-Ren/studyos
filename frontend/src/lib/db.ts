import Dexie, { type Table } from "dexie";
import type { LocalSyncSnapshot } from "./githubSync";
import type { StudyNote } from "./notes";
import type { Locale, ThemeMode } from "./preferences";
import type {
  AchievementState,
  AssessmentResult,
  DailyLog,
  Enrollment,
  FlashcardDeck,
  PracticeSubmission,
  Profile,
  RoadmapData,
} from "@/types/generated";

export interface LocalSetting {
  key: string;
  value: string;
}

export interface StoredAssessment {
  path: string;
  data: AssessmentResult;
}

export class StudyOSDatabase extends Dexie {
  settings!: Table<LocalSetting, string>;
  profiles!: Table<Profile & { key: string; updatedAt?: string }, string>;
  enrollments!: Table<Enrollment, string>;
  roadmaps!: Table<RoadmapData, string>;
  dailyLogs!: Table<DailyLog, string>;
  assessments!: Table<StoredAssessment, string>;
  achievements!: Table<AchievementState & { key: string }, string>;
  flashcardDecks!: Table<FlashcardDeck, string>;
  notes!: Table<StudyNote, string>;
  practiceSubmissions!: Table<PracticeSubmission, string>;

  constructor() {
    super("studyos-local-db");
    this.version(1).stores({
      settings: "key",
    });
    this.version(2).stores({
      settings: "key",
      profiles: "key",
      enrollments: "trackId",
      roadmaps: "trackId",
      dailyLogs: "date",
      assessments: "path",
      achievements: "key",
    });
    this.version(3).stores({
      settings: "key",
      profiles: "key",
      enrollments: "trackId",
      roadmaps: "trackId",
      dailyLogs: "date",
      assessments: "path",
      achievements: "key",
      flashcardDecks: "deckId",
      notes: "path",
    });
    this.version(4).stores({
      settings: "key",
      profiles: "key",
      enrollments: "trackId",
      roadmaps: "trackId",
      dailyLogs: "date",
      assessments: "path",
      achievements: "key",
      flashcardDecks: "deckId",
      notes: "path",
      practiceSubmissions: "id, trackId, exerciseId",
    });
  }
}

export const db = typeof window !== "undefined" ? new StudyOSDatabase() : null;

export async function savePreference(key: "locale" | "theme", value: Locale | ThemeMode) {
  if (!db) return;
  await db.settings.put({ key, value });
}

export async function loadPreference(key: "locale" | "theme"): Promise<string | undefined> {
  if (!db) return undefined;
  const row = await db.settings.get(key);
  return row?.value;
}

export async function setSetting(key: string, value: string): Promise<void> {
  if (!db) return;
  await db.settings.put({ key, value });
}

export async function getSetting(key: string): Promise<string | undefined> {
  if (!db) return undefined;
  return (await db.settings.get(key))?.value;
}

export async function exportLocalSnapshot(): Promise<LocalSyncSnapshot> {
  if (!db) {
    return {
      enrollments: {},
      roadmaps: {},
      dailyLogs: {},
      assessments: {},
      flashcardDecks: {},
      notes: {},
      practiceSubmissions: {},
    };
  }
  const [
    profRow,
    enrList,
    rmList,
    logList,
    assList,
    deckList,
    noteList,
    practiceList,
    achRow,
    treeSha,
    lastSyncAt,
  ] = await Promise.all([
    db.profiles.get("me"),
    db.enrollments.toArray(),
    db.roadmaps.toArray(),
    db.dailyLogs.toArray(),
    db.assessments.toArray(),
    db.flashcardDecks.toArray(),
    db.notes.toArray(),
    db.practiceSubmissions.toArray(),
    db.achievements.get("me"),
    getSetting("lastSyncedTreeSha"),
    getSetting("lastSyncAt"),
  ]);

  let profile: Profile | undefined;
  let profileUpdatedAt: string | undefined;
  if (profRow) {
    const { key: _k, updatedAt, ...rest } = profRow;
    void _k;
    profile = rest;
    profileUpdatedAt = updatedAt;
  }

  let achievements: AchievementState | undefined;
  if (achRow) {
    const { key: _k, ...rest } = achRow;
    void _k;
    achievements = rest;
  }

  const enrollments: Record<string, Enrollment> = {};
  for (const e of enrList) enrollments[e.trackId] = e;

  const roadmaps: Record<string, RoadmapData> = {};
  for (const r of rmList) roadmaps[r.trackId] = r;

  const dailyLogs: Record<string, DailyLog> = {};
  for (const l of logList) dailyLogs[l.date] = l;

  const assessments: Record<string, AssessmentResult> = {};
  for (const a of assList) assessments[a.path] = a.data;

  const flashcardDecks: Record<string, FlashcardDeck> = {};
  for (const d of deckList) flashcardDecks[d.deckId] = d;

  const notes: Record<string, StudyNote> = {};
  for (const n of noteList) notes[n.path] = n;

  const practiceSubmissions: Record<string, PracticeSubmission> = {};
  for (const sub of practiceList) {
    practiceSubmissions[`practice/${sub.trackId}/${sub.id}.json`] = sub;
  }

  return {
    profile,
    profileUpdatedAt,
    enrollments,
    roadmaps,
    dailyLogs,
    assessments,
    flashcardDecks,
    notes,
    practiceSubmissions,
    achievements,
    lastSyncedTreeSha: treeSha ?? null,
    lastSyncAt: lastSyncAt ?? null,
  };
}

export async function applyLocalSnapshot(snap: LocalSyncSnapshot): Promise<void> {
  if (!db) return;
  await db.transaction(
    "rw",
    [
      db.settings,
      db.profiles,
      db.enrollments,
      db.roadmaps,
      db.dailyLogs,
      db.assessments,
      db.achievements,
      db.flashcardDecks,
      db.notes,
      db.practiceSubmissions,
    ],
    async () => {
      if (snap.profile) {
        await db.profiles.put({
          key: "me",
          ...snap.profile,
          updatedAt: snap.profileUpdatedAt ?? new Date().toISOString(),
        });
      }
      if (snap.achievements) {
        await db.achievements.put({ key: "me", ...snap.achievements });
      }
      for (const e of Object.values(snap.enrollments)) {
        await db.enrollments.put(e);
      }
      for (const r of Object.values(snap.roadmaps)) {
        await db.roadmaps.put(r);
      }
      for (const l of Object.values(snap.dailyLogs)) {
        await db.dailyLogs.put(l);
      }
      for (const [path, data] of Object.entries(snap.assessments)) {
        await db.assessments.put({ path, data });
      }
      for (const deck of Object.values(snap.flashcardDecks ?? {})) {
        await db.flashcardDecks.put(deck);
      }
      for (const note of Object.values(snap.notes ?? {})) {
        await db.notes.put(note);
      }
      for (const sub of Object.values(snap.practiceSubmissions ?? {})) {
        await db.practiceSubmissions.put(sub);
      }
      if (snap.lastSyncedTreeSha) {
        await db.settings.put({ key: "lastSyncedTreeSha", value: snap.lastSyncedTreeSha });
      }
    },
  );
}
