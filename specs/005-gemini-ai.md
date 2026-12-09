# Spec 005 — Gemini AI Grader, Flashcard Generator & Tutor (R5)

- **Status**: Done
- **Release**: R5 (`v0.4.0`)
- **Branch**: `feat/005-r5-gemini-ai`
- **Owner**: Anti
- **Related**: ADR-0001, ADR-0003, `specs/004-practice-hub.md`

## 1. Goal
Integrate optional client-side AI features powered by the official `@google/genai` SDK (Interactions API with `gemini-4-hydrogen` default, `gemini-3.5-flash-lite` low-cost option, and `gemini-3.5-transcribe` speech transcription), using a Gemini API key stored strictly in local IndexedDB (`db.settings`) and never synced to GitHub:
1. **IELTS Writing AI Grader**: Evaluates Task 1/Task 2 responses against the 4 official IELTS criteria (`TA/TR`, `CC`, `LR`, `GRA`), returning structured scores (1.0–9.0), strengths, actionable fixes, and a sentence upgrade, saving feedback into `PracticeSubmission.aiFeedback`.
2. **IELTS Speaking Audio Recorder + AI Evaluator**: Records microphone audio via `MediaRecorder` (with optional typed/simulated transcript fallback for headless testing or no-mic environments), transcribes with `gemini-3.5-transcribe`, and grades `FC`, `LR`, `GRA`, and `P`.
3. **Note → Flashcards Generator**: Extracts structured FSRS-ready flashcards directly from any Knowledge Vault note into a deck in IndexedDB.
4. **Context-Aware Study Tutor**: Multi-turn stateful tutor (`previous_interaction_id`) aware of active tracks, levels, study streak, and due flashcards.

## 2. Acceptance Criteria
- [x] AC1 — `frontend/src/lib/geminiClient.ts` uses `@google/genai` (`ai.interactions.create` + `response_format` JSON schema) with `gemini-4-hydrogen` / `gemini-3.5-flash-lite` / `gemini-3.5-transcribe` (zero legacy SDK calls or deprecated models).
- [x] AC2 — Gemini API key & model preference live exclusively in local `db.settings` (`geminiApiKey`, `geminiModel`) and are excluded from `serializeSnapshotFiles` / ZIP sync exports that go to GitHub.
- [x] AC3 — Settings UI lets learners configure & test/save Gemini API key and choose model tier.
- [x] AC4 — Practice Hub integrates IELTS Writing AI grading + IELTS Speaking practice & grading; Notes View integrates AI Flashcard generation; Tutor view/panel offers stateful chat.
- [x] AC5 — Unit tests (`geminiClient.test.ts`) and Playwright E2E tests (mocked `generativelanguage.googleapis.com` network route on Desktop + Mobile) pass alongside full `./scripts/check.ps1`.

## 3. Progress Log (agent-loop)
| Iter | Objective | Verification |
|---|---|---|
| 01 | Spec, `geminiClient.ts` + Vitest unit tests | `geminiClient.test.ts` 4/4 pass |
| 02 | Integrate Settings, Practice (Writing + Speaking), Notes AI cards, Tutor view | Build + E2E Desktop & Mobile pass |
| 03 | i18n, Playwright mocked AI E2E, full check & PR | `./scripts/check.ps1` green (26 unit tests, 7 pytest, 2/2 E2E) |
