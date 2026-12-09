import { describe, expect, it } from "vitest";
import { buildGoogleCalendarLink, buildStudyScheduleIcs } from "@/lib/ics";

describe("ics calendar generator", () => {
  it("generates RFC 5545 VCALENDAR with daily and weekly review events", () => {
    const ics = buildStudyScheduleIcs({
      title: "StudyOS Focus, IELTS & Python",
      description: "90-minute daily session",
      startHour: 20,
      startMinute: 30,
      durationMinutes: 90,
      timezone: "Asia/Ho_Chi_Minh",
      startDate: new Date("2026-12-09T10:00:00Z"),
    });

    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics).toContain("RRULE:FREQ=DAILY");
    expect(ics).toContain("RRULE:FREQ=WEEKLY;BYDAY=SU");
    expect(ics).toContain("SUMMARY:StudyOS Focus\\, IELTS & Python");
    expect(ics).toContain("TZID=Asia/Ho_Chi_Minh:20261209T203000");
  });

  it("builds a Google Calendar render URL with encoded recurrence", () => {
    const url = buildGoogleCalendarLink({
      title: "StudyOS Daily",
      description: "Focus session",
      startHour: 20,
      startMinute: 0,
      durationMinutes: 60,
      timezone: "Asia/Ho_Chi_Minh",
      startDate: new Date("2026-12-09T10:00:00Z"),
    });

    expect(url).toContain("https://calendar.google.com/calendar/render?");
    expect(url).toContain("action=TEMPLATE");
    expect(url).toContain("RRULE%3AFREQ%3DDAILY");
    expect(url).toContain("ctz=Asia%2FHo_Chi_Minh");
  });
});
