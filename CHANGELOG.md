# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/). Entries are generated from Conventional Commits by release-please.

## [1.0.0] - 2026-12-09

### Added
- Accessibility & Ergonomics (WCAG 2.2 AA): skip-to-content link, `aria-current="page"` navigation landmarks, global `:focus-visible` high-contrast rings, and `?` Keyboard Shortcuts dialog (`Escape` / button toggle).
- Resilient React `StudyOSErrorBoundary` wrapping main views so IndexedDB study data stays protected and users can recover cleanly.
- Complete v1.0.0 documentation across `README.md`, `INSTRUCTION.md`, and `PLAN.md`.

## [0.5.0] - 2026-12-09

### Added
- Calendar & Notifications (`ics.ts` + `SettingsView`): RFC 5545 `.ics` export (recurring daily focus block + weekly Sunday review), 1-click Google Calendar template deep-link, daily focus start time preference, and Web Notification permission helper.
- Full IELTS 4-Skill Mock Exam inside `PlacementView` (`mockTest.ts`): evaluates Listening, Reading, Writing, and Speaking with official 0.5-band rounding and persists `kind: "mock"` `AssessmentResult`.
- Enhanced companion `studyos report --json-summary` aggregating weekly logs, practice scores, and latest assessments for `/schedule` Gmail digests.

## [0.4.0] - 2026-12-09

### Added
- Gemini AI integration via Current SDK `@google/genai` Interactions API (`gemini-4-hydrogen`, `gemini-3.5-flash-lite`, `gemini-3.5-transcribe`), with user API key & model preference stored exclusively in local IndexedDB.
- IELTS Writing AI Examiner (4-criterion Task 1/Task 2 band scoring + actionable improvements + upgraded sentence) and IELTS Speaking AI Studio (MediaRecorder voice capture / transcript evaluation).
- AI Flashcard Generator inside Knowledge Vault Notes (`addCardsToDeck`) and multi-turn StudyOS AI Tutor view (`TutorView`) aware of active levels, streak, due cards, and practice count.

## [0.3.0] - 2026-12-09

### Added
- Practice Hub (`PracticeView`) with Python Code Lab (Pyodide Web Worker + stdout capture + assertion test runner + 10s timeout) and 6 progressive Python exercises (`tracks/python/exercises/py-basics.json`).
- IELTS Practice Studio (`tracks/ielts/exercises/ielts-practice.json`): timed Academic Reading passage + MCQ grader, Listening drill with Web Speech audio playback & transcript toggle, and Writing Task 1/2 editor with live word counter.
- Pydantic schemas `PracticeExerciseSet` & `PracticeSubmission` (`schemas/*.schema.json`), Dexie v4 `practiceSubmissions` store, ZIP backup inclusion, GitHub sync under `practice/<trackId>/<id>.json`, and companion `studyos validate` / `validate-tracks` support.

## [0.2.0] - 2026-12-09

### Added
- Spaced Repetition Flashcards (`ts-fsrs`, target retention 0.9) with interval previews, starter IELTS AWL & Python Idioms decks, and CSV import/export.
- Markdown Knowledge Vault with YAML frontmatter, search, tag filters, preview, and GitHub conflict-copy sync.
- `.zip` full archive backup download in Settings and `studyos import-anki` CLI command in companion.

## [0.1.0] - 2026-12-09

### Added
- Placement Test schemas, `tracks/ielts` & `tracks/python` roadmaps + placement diagnostics.
- Local-first core domain engine (`dates` with 04:00 cutoff, `streak` with weekly freeze, `xp` + 15 badges, `scheduler` with honest pace forecast, `syncMerge` LWW + tombstones, `githubSync` Git Data API client with 422 retry).
- Full R2 MVP PWA UI: Onboarding, Today & Pomodoro Timer (Wake Lock), Progress Dashboard (16-week heatmap), Roadmap & Milestones, Placement Test Runner, Curated Resources Library, Settings & JSON Backup/GitHub Sync, `Ctrl+K` Command Palette, offline Service Worker, and VI/EN + Light/Dark modes.
