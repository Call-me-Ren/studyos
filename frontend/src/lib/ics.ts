export interface StudyCalendarConfig {
  title: string;
  description: string;
  startHour: number;
  startMinute: number;
  durationMinutes: number;
  timezone: string;
  startDate?: Date;
}

function pad2(n: number): string {
  return String(Math.floor(n)).padStart(2, "0");
}

function escapeIcsText(input: string): string {
  return input
    .replace(/\\/g, "\\\\")
    .replace(/\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatLocalIcsDateTime(date: Date, hour: number, minute: number): string {
  const y = date.getFullYear();
  const m = pad2(date.getMonth() + 1);
  const d = pad2(date.getDate());
  return `${y}${m}${d}T${pad2(hour)}${pad2(minute)}00`;
}

export function buildStudyScheduleIcs(config: StudyCalendarConfig): string {
  const baseDate = config.startDate ? new Date(config.startDate) : new Date();
  const safeHour = Math.max(0, Math.min(23, Math.floor(config.startHour)));
  const safeMin = Math.max(0, Math.min(59, Math.floor(config.startMinute)));
  const duration = Math.max(15, Math.min(480, Math.floor(config.durationMinutes)));

  const startDt = new Date(baseDate);
  startDt.setHours(safeHour, safeMin, 0, 0);
  const endDt = new Date(startDt.getTime() + duration * 60000);

  const dtStart = formatLocalIcsDateTime(startDt, startDt.getHours(), startDt.getMinutes());
  const dtEnd = formatLocalIcsDateTime(endDt, endDt.getHours(), endDt.getMinutes());
  const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");

  // Weekly Sunday review block at same time
  const sunday = new Date(startDt);
  const daysUntilSunday = (7 - sunday.getDay()) % 7;
  sunday.setDate(sunday.getDate() + daysUntilSunday);
  const sundayEnd = new Date(sunday.getTime() + 30 * 60000);

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//StudyOS//Personal Learning Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:studyos-daily-block@studyos.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${config.timezone}:${dtStart}`,
    `DTEND;TZID=${config.timezone}:${dtEnd}`,
    "RRULE:FREQ=DAILY",
    `SUMMARY:${escapeIcsText(config.title)}`,
    `DESCRIPTION:${escapeIcsText(config.description)}`,
    "END:VEVENT",
    "BEGIN:VEVENT",
    `UID:studyos-weekly-review@studyos.local`,
    `DTSTAMP:${stamp}`,
    `DTSTART;TZID=${config.timezone}:${formatLocalIcsDateTime(sunday, safeHour, safeMin)}`,
    `DTEND;TZID=${config.timezone}:${formatLocalIcsDateTime(sundayEnd, sundayEnd.getHours(), sundayEnd.getMinutes())}`,
    "RRULE:FREQ=WEEKLY;BYDAY=SU",
    "SUMMARY:StudyOS Weekly Review & Plan",
    "DESCRIPTION:Review streaks\\, mock scores\\, and next week's milestones in StudyOS.",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.join("\r\n") + "\r\n";
}

export function buildGoogleCalendarLink(config: StudyCalendarConfig): string {
  const baseDate = config.startDate ? new Date(config.startDate) : new Date();
  const startDt = new Date(baseDate);
  startDt.setHours(config.startHour, config.startMinute, 0, 0);
  const endDt = new Date(startDt.getTime() + config.durationMinutes * 60000);

  const startStr = formatLocalIcsDateTime(startDt, startDt.getHours(), startDt.getMinutes());
  const endStr = formatLocalIcsDateTime(endDt, endDt.getHours(), endDt.getMinutes());

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: config.title,
    details: config.description,
    dates: `${startStr}/${endStr}`,
    recur: "RRULE:FREQ=DAILY",
    ctz: config.timezone,
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export async function requestStudyNotificationPermission(): Promise<NotificationPermission | "unsupported"> {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  if (Notification.permission === "granted") return "granted";
  return Notification.requestPermission();
}

export function triggerLocalStudyReminder(title: string, body: string): boolean {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return false;
  }
  if (Notification.permission !== "granted") {
    return false;
  }
  new Notification(title, { body });
  return true;
}
