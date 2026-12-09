export type Locale = "vi" | "en";
export type ThemeMode = "light" | "dark";

export interface UserPreferences {
  locale: Locale;
  theme: ThemeMode;
}

export const DEFAULT_PREFERENCES: UserPreferences = {
  locale: "vi",
  theme: "light",
};

export function normalizeLocale(input: string | null | undefined): Locale {
  return input === "en" ? "en" : "vi";
}

export function normalizeTheme(input: string | null | undefined): ThemeMode {
  return input === "dark" ? "dark" : "light";
}

export function toggleLocale(current: Locale): Locale {
  return current === "vi" ? "en" : "vi";
}

export function toggleTheme(current: ThemeMode): ThemeMode {
  return current === "light" ? "dark" : "light";
}
