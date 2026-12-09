# ADR-0002: Subjects as Track Packs

- **Status**: Accepted
- **Date**: 2026-12-09

## Context
StudyOS starts with IELTS and Python but must grow to new subjects (e.g. Japanese, SQL, math) without rewriting the app.

## Decision
A subject is a **Track Pack**: a folder `tracks/<slug>/` with
- `track.json` — id, bilingual name, color, icon, skills, levels, enabled modules
- `roadmap.template.json` — phases → weeks → tasks (estimated minutes, skill, level, resource refs)
- `placement/test.json` — sections, items, scoring rules → level mapping
- `resources.json` — curated learning resources
- `decks/*.json` — starter flashcards (optional)
- `exercises/` — practice items (optional)

Exercises use **generic exercise types** (`mcq`, `fill-blank`, `short-answer`, `predict-output`, `essay`, `code`, `audio-response`, `timed-reading`, `listening`, `flashcard`). Specialised UI modules (e.g. `python-runner`, `ielts-writing`, `ielts-speaking`) register themselves in a frontend module registry and are enabled per track via `track.json.modules`.

All pack files are validated by JSON Schemas generated from the companion's Pydantic models (`studyos validate-tracks`). The `studyos-track-author` skill lets Antigravity generate new packs.

## Consequences
- ✅ A new subject usually needs only JSON/Markdown content.
- ✅ Packs are public, reviewable content; personal progress stays in `studyos-data`.
- ⚠️ Truly new interaction types still require a code module.
- ⚠️ Pack content must be original or properly linked (no copyrighted exam material).
