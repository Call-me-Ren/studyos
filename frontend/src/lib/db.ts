import Dexie, { type Table } from "dexie";
import type { Locale, ThemeMode } from "./preferences";

export interface LocalSetting {
  key: string;
  value: string;
}

export class StudyOSDatabase extends Dexie {
  settings!: Table<LocalSetting, string>;

  constructor() {
    super("studyos-local-db");
    this.version(1).stores({
      settings: "key",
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
