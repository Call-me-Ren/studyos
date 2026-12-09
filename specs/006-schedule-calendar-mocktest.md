# Spec 006 — Study Schedule, Calendar (.ics), PWA Reminders, Mock Test & Weekly Report (R6)

- **Status**: Done
- **Release**: R6 (`v0.5.0`)
- **Branch**: `feat/006-r6-calendar-and-mocktest`
- **Owner**: Anti
- **Related**: ADR-0001, ADR-0003, `specs/005-gemini-ai.md`

## 1. Goal
Add scheduling, reminders, full exam simulation, and richer weekly reporting:
1. **Calendar & Reminders**:
   - RFC 5545 `.ics` generator (`ics.ts`) creating recurring daily focus blocks + weekly review events for download/import into Google Calendar, Apple Calendar, or Outlook.
   - Direct 1-click Google Calendar template deep-link (`calendar.google.com/calendar/render?...`) for frictionless browser scheduling without OAuth gates.
   - Local PWA study reminder preference & browser Notification permission helper in Settings.
2. **Full IELTS 4-Skill Mock Test**:
   - Timed Listening + Reading + Writing + Speaking simulator (`mockTest.ts`) using official IELTS 0.5-band rounding (`floor/half/up` at `.25` and `.75`), persisting a `kind: "mock"` `AssessmentResult` into Dexie (`db.assessments`) & `studyos-data`.
3. **Companion Weekly Digest Report**:
   - Enhance `studyos report` in `companion/studyos/cli.py` to aggregate `logs/`, `practice/`, and `assessments/` into `data/reports/weekly/YYYY-WXX.md` (with optional `--json-summary` output for Antigravity `/schedule` Gmail automation).

## 2. Acceptance Criteria
- [x] AC1 — `frontend/src/lib/ics.ts` generates valid RFC 5545 `.ics` files (`BEGIN:VCALENDAR`, `RRULE:FREQ=DAILY`, `VEVENT`) and Google Calendar render links (unit-tested).
- [x] AC2 — `frontend/src/lib/mockTest.ts` computes official IELTS section & overall 0.5-rounded band scores and produces a valid `AssessmentResult` (unit-tested).
- [x] AC3 — SettingsView adds Study Schedule time picker, `.ics` download button, Google Calendar link, and browser reminder notification toggle; `PlacementView` supports switching between Diagnostic Placement and Full IELTS Mock Exam.
- [x] AC4 — `companion/studyos/cli.py` `report` command summarizes sessions, practice submissions, and assessments, verified with `pytest` in `test_cli.py`.
- [x] AC5 — `./scripts/check.ps1` + Playwright E2E (Desktop + Mobile) covering Schedule/Calendar UI & Full IELTS Mock Test pass cleanly.

## 3. Progress Log (agent-loop)
| Iter | Objective | Verification |
|---|---|---|
| 01 | Spec, `ics.ts`, `mockTest.ts` + Vitest tests | `ics.test.ts` + `mockTest.test.ts` written |
| 02 | Settings Calendar/Notifications + Full Mock Exam UI + Companion report | CLI + UI + E2E updated |
| 03 | i18n, Playwright E2E, full check & PR | Verified via `./scripts/check.ps1` |
