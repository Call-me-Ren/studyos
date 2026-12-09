---
name: studyos-feature
description: End-to-end feature development workflow for StudyOS — Spec -> Design (ui-ux-pro-max / Mobbin / Figma) -> Feature Branch -> agent-loop -> Verification -> PR.
---

# StudyOS Feature Development Skill

Use this skill for all feature, UI, and architecture work on StudyOS.

## 1. Pre-flight
1. Read `RULE.md`, `PLAN.md`, `AGENTS.md`, and relevant `docs/adr/` files.
2. Check `design-system/studyos/MASTER.md` if the feature touches UI.

## 2. Spec-Driven Step
1. Create `specs/NNN-<short-name>.md` from `specs/_TEMPLATE.md`.
2. Define Goal, User Stories, Acceptance Criteria, Data/Schema impact, UI/UX states, and Test Plan.
3. Get user approval on non-trivial specs before writing implementation code.

## 3. Design Step (for UI changes)
1. Consult `design-system/studyos/MASTER.md` (generated via `ui-ux-pro-max`).
2. Reference patterns with Mobbin (`search_screens`, `search_flows`) if designing a new screen.
3. Update/create the Figma design (`figma-generate-library` / `figma-generate-design`) and align with the user; implement using `figma-design-to-code` rules when Figma frames exist.
4. Verify Vietnamese diacritics support in typography and bilingual VI/EN i18n keys.

## 4. Branch & Agent-Loop Implementation
1. Ensure clean `main`, then create a branch:
   ```powershell
   git checkout -b feat/NNN-<short-name>
   ```
2. Follow the **5-stage `agent-loop`** (`Plan -> Act -> Observe -> Verify -> Remember`), capped at 10–20 iterations:
   - Update Pydantic schemas in `companion/studyos/schemas/` first if data shapes change, then run `uv run studyos export-schema` and regenerate TS types.
   - Keep pure business logic (FSRS, streak, XP, scheduler, sync merge) in `frontend/src/lib/` with thorough Vitest unit tests.
   - Add i18n keys to both `frontend/messages/vi.json` and `frontend/messages/en.json`.
   - Record each iteration in the spec's Progress Log.

## 5. Verification & PR
Run the full local gate (identical to CI):
```powershell
./scripts/check.ps1
```
For UI changes, also inspect desktop and mobile screenshots via the browser subagent or Playwright.
Commit with English **Conventional Commits** (`feat(scope): ...`), push, open a PR to `main`, and merge only when CI is green.
