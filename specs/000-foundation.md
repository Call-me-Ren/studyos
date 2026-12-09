# Spec 000 — Foundation (R0)

- **Status**: In progress
- **Release**: R0
- **Branch**: `chore/r0-foundation`
- **Related**: ADR-0001, ADR-0002, ADR-0003

## 1. Goal
Establish the repository, documentation, tooling, schemas, design system and CI/CD so every later feature can follow the spec → design → agent-loop workflow and ship automatically to GitHub Pages.

## 2. User stories
- As the learner, I can open a deployed "Hello StudyOS" page on my phone and PC, switch VI/EN and light/dark.
- As Anti, I have project skills and rules that tell me how to build features and coach the learner.
- As a developer, one command runs every quality gate locally, identical to CI.

## 3. Acceptance criteria
- [x] Docs (`README`, `RULE`, `PLAN`, `INSTRUCTION`, `AGENTS`) describe the local-first + two-repo architecture.
- [x] ADR 0001–0003 exist; `specs/_TEMPLATE.md` exists.
- [x] `.agents/skills/` contains `studyos-feature`, `studyos-coach`, `studyos-track-author`.
- [x] `companion/`: `uv run studyos --help` works; `export-schema`, `validate`, `validate-tracks` commands exist; ruff + pytest pass.
- [x] `schemas/*.schema.json` generated; TS types generated in `frontend/src/types/generated/`; regeneration produces no diff.
- [x] `tracks/ielts` and `tracks/python` have valid `track.json` and `resources.json`.
- [x] `design-system/studyos/MASTER.md` exists with a Vietnamese-capable font pairing.
- [x] `frontend/`: Next.js static export with `basePath=/studyos`, Tailwind, VI/EN toggle, light/dark toggle, Vitest + Playwright; lint, typecheck, test, build pass.
- [x] `.github/workflows/ci.yml` and `deploy-pages.yml` exist.
- [ ] GitHub repos `studyos` (public, Pages enabled) and `studyos-data` (private) exist and CI is green on GitHub.

## 4. Data & schema
Initial Pydantic models: `Localized`, `Track`, `Resource`, `ResourceList`, `RoadmapTemplate`, `Profile`, `StudySession`, `DailyLog`.

## 5. UI / UX
Hello page following the design system tokens; language + theme toggles accessible by keyboard.

## 6. Technical design
See `implementation_plan.md` and ADRs.

## 7. Test plan
- `./scripts/check.ps1` (companion ruff/pytest, schema drift, tracks validation, frontend lint/typecheck/vitest/build, Playwright smoke on desktop + mobile).

## 8. Out of scope
Real features (placement, roadmap, sync) — R2+.

## 9. Progress log
| Iter | Goal | Verify result |
|---|---|---|
| 01 | Docs, ADRs, specs, skills, companion, tracks, design system, frontend, CI | ESLint flat-config & TS barrel collisions fixed |
| 02 | Full R0 check suite (`./scripts/check.ps1`) | Pass: ruff, pytest 5/5, 10 schemas, 2 tracks, lint, tsc, vitest 2/2, next build, Playwright 2/2 |
