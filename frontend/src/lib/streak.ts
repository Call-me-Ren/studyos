import { addDays, getIsoWeekKey } from "./dates";

export interface StreakSummary {
  currentStreak: number;
  longestStreak: number;
  frozenDates: string[];
  freezeAvailableThisWeek: boolean;
  studiedToday: boolean;
}

/**
 * Compute current and longest streaks in chronological order from YYYY-MM-DD dates.
 * Grants at most 1 automatic streak freeze per ISO week (chronologically on the
 * first missed day that would otherwise break an active streak).
 */
export function computeStreak(rawDates: string[], todayStudyDate: string): StreakSummary {
  const activeSet = new Set(rawDates.filter((d) => d <= todayStudyDate));
  const studiedToday = activeSet.has(todayStudyDate);
  const currentWeekKey = getIsoWeekKey(todayStudyDate);

  if (activeSet.size === 0) {
    return {
      currentStreak: 0,
      longestStreak: 0,
      frozenDates: [],
      freezeAvailableThisWeek: true,
      studiedToday: false,
    };
  }

  const sorted = [...activeSet].sort();
  const firstDate = sorted[0];
  const frozenSet = new Set<string>();
  const usedFreezeWeeks = new Set<string>();

  let running = 0;
  let longest = 0;
  let cursor = firstDate;
  const yesterday = addDays(todayStudyDate, -1);

  while (cursor <= todayStudyDate) {
    if (activeSet.has(cursor)) {
      running += 1;
      if (running > longest) longest = running;
    } else if (cursor === todayStudyDate) {
      // Today hasn't ended yet; don't break streak or consume a freeze.
    } else {
      const weekKey = getIsoWeekKey(cursor);
      const nextDay = addDays(cursor, 1);
      const canBridgeFuture = nextDay <= todayStudyDate && activeSet.has(nextDay);
      const canBridgeYesterday = cursor === yesterday && !studiedToday;

      if (running > 0 && !usedFreezeWeeks.has(weekKey) && (canBridgeFuture || canBridgeYesterday)) {
        usedFreezeWeeks.add(weekKey);
        frozenSet.add(cursor);
      } else {
        running = 0;
      }
    }
    cursor = addDays(cursor, 1);
  }

  return {
    currentStreak: running,
    longestStreak: Math.max(longest, running),
    frozenDates: [...frozenSet].sort(),
    freezeAvailableThisWeek: !usedFreezeWeeks.has(currentWeekKey),
    studiedToday,
  };
}
