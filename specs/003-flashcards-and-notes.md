# Spec 003 — Flashcards (FSRS), Knowledge Vault & Backup (R3)

- **Status**: Done
- **Release**: R3 (`v0.2.0`)
- **Branch**: `feat/003-r3-flashcards-and-notes`
- **Owner**: Anti
- **Related**: ADR-0001, ADR-0003, `specs/002-mvp.md`

## 1. Goal
Add Spaced Repetition Flashcards powered by FSRS (`ts-fsrs`), a Markdown Knowledge Vault with tags and search, CSV/ZIP backup export-import, GitHub sync for decks & notes (including conflict copies), and companion `.apkg` Anki import.

## 2. User stories
- As a learner, I can load starter IELTS/Python decks or add my own cards, review due cards with FSRS ratings (`Again/Hard/Good/Easy`), and import/export CSV.
- As a learner, I can write and search Markdown study notes tagged by track/topic, preview formatted Markdown, and sync notes to `studyos-data`.
- As a PC learner, I can import an Anki `.apkg` deck into `data/flashcards/` using `studyos import-anki`.

## 3. Acceptance criteria
- [x] AC1 — `tracks/ielts/decks/awl-core.json` and `tracks/python/decks/python-core.json` bundled and validated.
- [x] AC2 — `fsrsEngine.ts` wraps `ts-fsrs` (`request_retention: 0.9`), computes next intervals and updates `FsrsCardState` (unit-tested).
- [x] AC3 — Knowledge Vault (`notes-view.tsx`) supports create/edit/preview/tag-filter/search/delete (tombstone) for Markdown notes with YAML frontmatter.
- [x] AC4 — GitHub Sync syncs `flashcards/*.json` and `notes/**/*.md` (creating `.conflict-YYYY-MM-DD.md` if edited on both sides).
- [x] AC5 — Settings supports `.zip` backup download alongside JSON, and Flashcards supports CSV import/export.
- [x] AC6 — Companion CLI adds `studyos import-anki` (tested with pytest using a synthetic `.apkg` archive).
- [x] AC7 — Full `./scripts/check.ps1` + Playwright E2E (Desktop + Mobile) pass.

## 4. Progress log (agent-loop)
| Iter | Mục tiêu | Kết quả verify |
|---|---|---|
| 01 | Spec + starter decks + companion Anki import | `ruff`, `pytest` 6/6, `validate-tracks` pass |
| 02 | FSRS engine, Markdown Vault, ZIP & GitHub sync + tests | `tsc --noEmit` & Vitest 18/18 pass |
| 03 | Flashcards & Notes UI + Mobile More sheet + Playwright E2E | `./scripts/check.ps1` green (Playwright 2/2) |
