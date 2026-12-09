# Spec 004 — Practice Hub: Python Runner & IELTS Practice (R4)

- **Status**: Done
- **Release**: R4 (`v0.3.0`)
- **Branch**: `feat/004-r4-practice-hub`
- **Owner**: Anti
- **Related**: ADR-0001, ADR-0002, ADR-0003, `specs/003-flashcards-and-notes.md`

## 1. Goal
Provide an interactive Practice Hub inside StudyOS for both tracks:
1. **Python Coding Lab**: browser-native Python execution via Pyodide Web Worker (10s execution timeout, stdout/stderr capture, assertion test runner) + 6 foundational coding exercises for beginner-to-practical Python.
2. **IELTS Practice Studio**:
   - **Timed Reading**: Academic passages with countdown timer and MCQ comprehension questions with explanations.
   - **Writing Editor (Task 1 & Task 2)**: Prompt selector, live word counter against 150/250 word targets, elapsed timer, and local draft saving.
   - **Listening Drill**: Built-in browser speech playback (Web Speech API `speechSynthesis` with playback speed & replay) + toggleable transcript + comprehension MCQs so it works offline without broken external MP3 links.
3. **Persistence & Sync**: Every completed attempt saves a `PracticeSubmission` in IndexedDB (`db.practiceSubmissions`), logs study minutes into `DailyLog`, awards XP/badges, and syncs under `practice/<trackId>/<id>.json` with `studyos-data`.

## 2. Acceptance Criteria
- [x] AC1 — Pydantic schemas `PracticeExerciseSet` and `PracticeSubmission` exported cleanly to JSON Schema and TypeScript (`gen:types`).
- [x] AC2 — `tracks/python/exercises/py-basics.json` (6 coding exercises with assertion test cases) and `tracks/ielts/exercises/ielts-practice.json` (Reading, Writing Task 1 & 2, Listening drill) pass `studyos validate-tracks` and bundle into `tracks.generated.json`.
- [x] AC3 — `frontend/public/pyodide-worker.js` executes Python code in an isolated Web Worker with stdout capture and assertion test evaluation; `practice.ts` provides pure scoring, word-count, submission builder, and worker timeout handling (unit tested).
- [x] AC4 — `practice-view.tsx` renders Python Code Lab and IELTS Practice tabs cleanly on Desktop (`1440px`) and Mobile (`390px`), wired into `studyos-app.tsx` (`nav`, mobile More sheet, `Ctrl+K`, `vi.json`/`en.json`).
- [x] AC5 — `db.ts` (v4), `syncMerge.ts`, and `githubSync.ts` persist and sync `practice/<trackId>/<id>.json` + `companion/studyos/cli.py` `validate` checks `practice/**/*.json`.
- [x] AC6 — `./scripts/check.ps1` + Playwright E2E (Desktop + Mobile) pass cleanly.

## 3. Progress Log (agent-loop)
| Iter | Objective | Verification |
|---|---|---|
| 01 | Spec, schemas, starter exercise packs, companion validation | `pytest` 6/6, `validate-tracks`, `gen:types` pass |
| 02 | Pyodide worker, pure practice helpers, Dexie/Sync updates, Vitest | `practice.test.ts` + schema tests written |
| 03 | Practice Hub UI, i18n, Playwright E2E, full check & PR | `./scripts/check.ps1` green (ruff, pytest 7/7, vitest 22/22, E2E 2/2) |
