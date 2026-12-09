export interface HeatmapCell {
  date: string;
  minutes: number;
  level: 0 | 1 | 2 | 3 | 4;
}

/**
 * Convert an ISO timestamp into a YYYY-MM-DD study date using the configured
 * timezone and cutoff hour (default 04:00 so late-night study counts for yesterday).
 */
export function getStudyDate(
  input: Date | string = new Date(),
  timeZone: string = "Asia/Ho_Chi_Minh",
  dayCutoffHour: number = 4,
): string {
  const dt = typeof input === "string" ? new Date(input) : input;
  const shifted = new Date(dt.getTime() - dayCutoffHour * 3600 * 1000);
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(shifted);

  const year = parts.find((p) => p.type === "year")?.value ?? "1970";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}-${month}-${day}`;
}

/** Add signed days to a YYYY-MM-DD string in UTC calendar space. */
export function addDays(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return dt.toISOString().slice(0, 10);
}

/** Difference in whole calendar days (b - a). */
export function diffDays(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  const msA = Date.UTC(ay, am - 1, ad);
  const msB = Date.UTC(by, bm - 1, bd);
  return Math.round((msB - msA) / 86400000);
}

/** ISO week key (e.g. "2026-W50") for a YYYY-MM-DD study date. */
export function getIsoWeekKey(dateStr: string): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  const dayNum = date.getUTCDay() || 7;
  date.setUTCDate(date.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((date.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, "0")}`;
}

/** Build a GitHub-style activity heatmap array covering `weeks * 7` days ending on `endDate`. */
export function buildHeatmapCells(
  minutesByDate: Record<string, number>,
  endDate: string,
  weeks: number = 16,
): HeatmapCell[] {
  const totalDays = weeks * 7;
  const cells: HeatmapCell[] = [];
  for (let offset = -(totalDays - 1); offset <= 0; offset++) {
    const date = addDays(endDate, offset);
    const minutes = minutesByDate[date] ?? 0;
    let level: 0 | 1 | 2 | 3 | 4 = 0;
    if (minutes >= 90) level = 4;
    else if (minutes >= 50) level = 3;
    else if (minutes >= 25) level = 2;
    else if (minutes > 0) level = 1;
    cells.push({ date, minutes, level });
  }
  return cells;
}
