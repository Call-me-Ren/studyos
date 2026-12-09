---
description: Core StudyOS project rules (auto-loaded). Source of truth is RULE.md and AGENTS.md.
---

# StudyOS Project Rules

1. **Read first**: `AGENTS.md`, `RULE.md`, `PLAN.md`, relevant `docs/adr/*` and `specs/*` before changing code or learning data.
2. **Spec-first**: every feature starts with `specs/NNN-<name>.md`; implement with the `agent-loop` skill until all quality gates exit 0 (cap 10–20 iterations, stop on blockers). Use the project skill `studyos-feature`.
3. **Git**: never commit directly to `main`; branch `feat/NNN-*`, `fix/*`, `docs/*`, `chore/*`; English Conventional Commits; merge via PR only when CI is green.
4. **Architecture** (ADR-0001): local-first PWA (Next.js static export on GitHub Pages) + IndexedDB + GitHub API sync to the private `studyos-data` repo cloned at `./data` (gitignored). The Python companion is a CLI/local tool, not a required server.
5. **Schemas**: Pydantic models in `companion/studyos/schemas/` are the single source; regenerate `schemas/` and `frontend/src/types/generated/` with `uv run studyos export-schema`; never hand-edit generated files.
6. **Data**: never commit personal data or secrets to this public repo; records use ULID ids, `updatedAt`, tombstones; logs/assessments/practice are append-only; after editing `data/` run `studyos validate` then `studyos sync`.
7. **UI**: follow `design-system/studyos/MASTER.md`; bilingual VI/EN via i18n keys only; Vietnamese-capable fonts; mobile-first; WCAG 2.2 AA; use `ui-ux-pro-max`, `ui-styling`, Mobbin and Figma skills.
8. **Coaching**: hints before answers; grade IELTS with official criteria; be honest about progress; use the `studyos-coach` skill.
