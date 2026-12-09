import type { AssessmentResult, DailyLog, FlashcardDeck, RoadmapData } from "@/types/generated";
import type { Localized } from "@/types/generated";

export interface BadgeDefinition {
  id: string;
  title: Localized;
  description: Localized;
  icon: string;
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: "first-session",
    title: { vi: "Khởi động", en: "First Step" },
    description: { vi: "Hoàn thành phiên học đầu tiên", en: "Complete your first study session" },
    icon: "sparkles",
  },
  {
    id: "streak-3",
    title: { vi: "Nhịp 3 ngày", en: "3-Day Rhythm" },
    description: { vi: "Duy trì chuỗi học 3 ngày", en: "Maintain a 3-day study streak" },
    icon: "flame",
  },
  {
    id: "streak-7",
    title: { vi: "Trọn một tuần", en: "Full Week" },
    description: { vi: "Duy trì chuỗi học 7 ngày", en: "Maintain a 7-day study streak" },
    icon: "flame",
  },
  {
    id: "streak-14",
    title: { vi: "Hai tuần bền bỉ", en: "Two-Week Grit" },
    description: { vi: "Duy trì chuỗi học 14 ngày", en: "Maintain a 14-day study streak" },
    icon: "trophy",
  },
  {
    id: "streak-30",
    title: { vi: "Kỷ luật thép", en: "Iron Discipline" },
    description: { vi: "Duy trì chuỗi học 30 ngày", en: "Maintain a 30-day study streak" },
    icon: "crown",
  },
  {
    id: "hours-5",
    title: { vi: "5 giờ tập trung", en: "5 Focus Hours" },
    description: { vi: "Tích lũy 5 giờ học thực tế", en: "Log 5 hours of focused study" },
    icon: "clock",
  },
  {
    id: "hours-25",
    title: { vi: "25 giờ bền bỉ", en: "25 Focus Hours" },
    description: { vi: "Tích lũy 25 giờ học thực tế", en: "Log 25 hours of focused study" },
    icon: "clock",
  },
  {
    id: "hours-100",
    title: { vi: "Cột mốc 100 giờ", en: "100-Hour Milestone" },
    description: { vi: "Tích lũy 100 giờ học thực tế", en: "Log 100 hours of focused study" },
    icon: "award",
  },
  {
    id: "tasks-5",
    title: { vi: "Người giải quyết", en: "Task Finisher" },
    description: { vi: "Hoàn thành 5 nhiệm vụ lộ trình", en: "Complete 5 roadmap milestones" },
    icon: "check-circle",
  },
  {
    id: "tasks-25",
    title: { vi: "Chinh phục lộ trình", en: "Roadmap Master" },
    description: { vi: "Hoàn thành 25 nhiệm vụ lộ trình", en: "Complete 25 roadmap milestones" },
    icon: "compass",
  },
  {
    id: "placement-ielts",
    title: { vi: "Định vị IELTS", en: "IELTS Calibrated" },
    description: { vi: "Hoàn thành test đầu vào IELTS", en: "Complete the IELTS placement test" },
    icon: "book-open",
  },
  {
    id: "placement-python",
    title: { vi: "Định vị Python", en: "Python Calibrated" },
    description: { vi: "Hoàn thành test đầu vào Python", en: "Complete the Python placement test" },
    icon: "terminal",
  },
  {
    id: "polymath",
    title: { vi: "Song hành hai kỹ năng", en: "Dual-Track Learner" },
    description: { vi: "Học cả IELTS và Python trong cùng một ngày", en: "Study both IELTS and Python on the same day" },
    icon: "layers",
  },
  {
    id: "early-bird",
    title: { vi: "Chào ngày mới", en: "Early Bird" },
    description: { vi: "Học một phiên trước 08:00 sáng", en: "Complete a session before 08:00 AM" },
    icon: "sunrise",
  },
  {
    id: "night-owl",
    title: { vi: "Cú đêm chăm chỉ", en: "Night Owl" },
    description: { vi: "Học một phiên sau 22:00 tối", en: "Complete a session after 22:00 PM" },
    icon: "moon",
  },
];

export interface XpSummary {
  totalXp: number;
  level: number;
  nextLevelXp: number;
  currentLevelFloorXp: number;
  totalMinutes: number;
  completedTasks: number;
}

export function computeLevel(xp: number): number {
  return Math.floor(Math.sqrt(Math.max(0, xp) / 50));
}

export function computeXpSummary(
  logs: DailyLog[],
  roadmaps: RoadmapData[],
  longestStreak: number,
  decks: FlashcardDeck[] = [],
): XpSummary {
  let totalMinutes = 0;
  for (const log of logs) {
    for (const s of log.sessions ?? []) {
      if (!s.deleted) totalMinutes += s.durationMinutes;
    }
  }

  let completedTasks = 0;
  for (const rm of roadmaps) {
    for (const m of rm.milestones ?? []) {
      if (!m.deleted && m.status === "done") completedTasks += 1;
    }
  }

  let reviewedReps = 0;
  for (const deck of decks) {
    for (const card of deck.cards ?? []) {
      if (!card.deleted && card.fsrs) reviewedReps += card.fsrs.reps;
    }
  }

  const streakBonus = longestStreak * 5;
  const totalXp = totalMinutes + completedTasks * 10 + reviewedReps + streakBonus;
  const level = computeLevel(totalXp);
  const currentLevelFloorXp = level * level * 50;
  const nextLevelXp = (level + 1) * (level + 1) * 50;

  return {
    totalXp,
    level,
    nextLevelXp,
    currentLevelFloorXp,
    totalMinutes,
    completedTasks,
  };
}

export function evaluateUnlockedBadges(
  logs: DailyLog[],
  roadmaps: RoadmapData[],
  assessments: AssessmentResult[],
  longestStreak: number,
  existing: Record<string, string> = {},
  nowIso: string = new Date().toISOString(),
): Record<string, string> {
  const next = { ...existing };
  const unlock = (id: string) => {
    if (!next[id]) next[id] = nowIso;
  };

  let sessionCount = 0;
  let totalMinutes = 0;
  let hasDualDay = false;
  let hasEarly = false;
  let hasLate = false;

  for (const log of logs) {
    const active = (log.sessions ?? []).filter((s) => !s.deleted);
    if (active.length > 0) {
      const tracksToday = new Set(active.map((s) => s.trackId));
      if (tracksToday.has("ielts") && tracksToday.has("python")) hasDualDay = true;
    }
    for (const s of active) {
      sessionCount += 1;
      totalMinutes += s.durationMinutes;
      const hour = new Date(s.startedAt).getHours();
      if (hour >= 4 && hour < 8) hasEarly = true;
      if (hour >= 22 || hour < 4) hasLate = true;
    }
  }

  let doneTasks = 0;
  for (const rm of roadmaps) {
    doneTasks += (rm.milestones ?? []).filter((m) => !m.deleted && m.status === "done").length;
  }

  if (sessionCount >= 1) unlock("first-session");
  if (longestStreak >= 3) unlock("streak-3");
  if (longestStreak >= 7) unlock("streak-7");
  if (longestStreak >= 14) unlock("streak-14");
  if (longestStreak >= 30) unlock("streak-30");
  if (totalMinutes >= 300) unlock("hours-5");
  if (totalMinutes >= 1500) unlock("hours-25");
  if (totalMinutes >= 6000) unlock("hours-100");
  if (doneTasks >= 5) unlock("tasks-5");
  if (doneTasks >= 25) unlock("tasks-25");
  if (assessments.some((a) => !a.deleted && a.trackId === "ielts" && a.kind === "placement")) {
    unlock("placement-ielts");
  }
  if (assessments.some((a) => !a.deleted && a.trackId === "python" && a.kind === "placement")) {
    unlock("placement-python");
  }
  if (hasDualDay) unlock("polymath");
  if (hasEarly) unlock("early-bird");
  if (hasLate) unlock("night-owl");

  return next;
}
