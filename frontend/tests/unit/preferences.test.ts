import { describe, expect, it } from "vitest";
import {
  DEFAULT_PREFERENCES,
  normalizeLocale,
  normalizeTheme,
  toggleLocale,
  toggleTheme,
} from "@/lib/preferences";

describe("preferences helpers", () => {
  it("normalizes unknown locale and theme safely", () => {
    expect(DEFAULT_PREFERENCES).toEqual({ locale: "vi", theme: "light" });
    expect(normalizeLocale("en")).toBe("en");
    expect(normalizeLocale("fr")).toBe("vi");
    expect(normalizeLocale(null)).toBe("vi");
    expect(normalizeTheme("dark")).toBe("dark");
    expect(normalizeTheme("other")).toBe("light");
  });

  it("toggles locale and theme cleanly", () => {
    expect(toggleLocale("vi")).toBe("en");
    expect(toggleLocale("en")).toBe("vi");
    expect(toggleTheme("light")).toBe("dark");
    expect(toggleTheme("dark")).toBe("light");
  });
});
