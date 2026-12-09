# Spec 007 — Accessibility, Error Boundaries, Keyboard Shortcuts & v1.0.0 Release (R7)

- **Status**: Done
- **Release**: R7 (`v1.0.0`)
- **Branch**: `feat/007-r7-v1-polish`
- **Owner**: Anti
- **Related**: ADR-0001..0003, `specs/006-schedule-calendar-mocktest.md`

## 1. Goal
Polish StudyOS for public v1.0.0 release across accessibility (WCAG 2.2 AA), resilience, keyboard ergonomics, and user documentation:
1. **WCAG 2.2 AA Accessibility & Keyboard Ergonomics**:
   - Skip-to-main-content link (`#main-content`), `aria-current="page"` on active desktop and mobile nav buttons, crisp global `focus-visible` rings.
   - Global `?` Keyboard Shortcuts Help modal (`Shift+/` outside form fields + top-bar `?` button).
2. **Error Resilience**:
   - React ErrorBoundary wrapping `<main>` with bilingual recovery UI and Reset/Return to Today button.
3. **Final v1.0 Documentation & Release Hygiene**:
   - Update `README.md`, `INSTRUCTION.md`, `PLAN.md` (R0–R7 all done), and `CHANGELOG.md` for `v1.0.0`.
   - Verify automated DOM/a11y checks in Playwright (`lang`, landmark `main`, active `aria-current`, single `h1`, zero horizontal overflow on Desktop + Mobile) and green `./scripts/check.ps1` + GitHub Pages live HTTP 200.

## 2. Acceptance Criteria
- [x] AC1 — `error-boundary.tsx` catches unexpected render failures cleanly without blank screen.
- [x] AC2 — Skip link, `aria-current="page"`, global `:focus-visible` outline, and `?` Keyboard Shortcuts dialog work across Desktop & Mobile.
- [x] AC3 — `README.md`, `INSTRUCTION.md`, `PLAN.md`, and `CHANGELOG.md` updated cleanly for `v1.0.0`.
- [x] AC4 — `./scripts/check.ps1` (Python `ruff` + `pytest`, JS lint + typecheck + Vitest + static `next build` + Playwright Desktop & Mobile with DOM a11y assertions) passes with zero errors/warnings.
- [x] AC5 — Merged to `main`, tagged `v1.0.0`, and `Deploy GitHub Pages` green with live `https://call-me-ren.github.io/studyos/` HTTP 200.

## 3. Progress Log (agent-loop)
| Iter | Objective | Verification |
|---|---|---|
| 01 | Spec, ErrorBoundary, focus-visible CSS, Skip link, Shortcuts modal | Implemented cleanly |
| 02 | Docs update (`README`, `INSTRUCTION`, `PLAN`, `CHANGELOG`), E2E a11y + shortcut checks | Docs & E2E updated |
| 03 | Full `./scripts/check.ps1`, PR, merge, `v1.0.0` tag, Pages live verification | Verified cleanly |
