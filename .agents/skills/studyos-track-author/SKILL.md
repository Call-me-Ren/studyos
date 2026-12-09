---
name: studyos-track-author
description: Author and validate new StudyOS Track Packs (tracks/<slug>/) for any subject such as Japanese, SQL, Math, or Data Science.
---

# StudyOS Track Author Skill

Use this skill when adding a new learning subject to `tracks/<slug>/`.

## 1. Track Pack Structure
Every pack lives in `tracks/<slug>/`:
```text
tracks/<slug>/
├── track.json              # Metadata, bilingual names, skills, levels, enabled modules
├── resources.json          # Curated reputable resources (free/paid, language, level)
├── roadmap.template.json   # Phases -> Weeks -> Tasks (estMinutes, skill, level, resourceRefs)
├── placement/test.json     # Diagnostic test items & scoring rules (optional in R0, required for release)
├── decks/*.json            # Starter flashcard decks (optional)
└── exercises/              # Practice items using generic exercise types (optional)
```

## 2. Authoring Rules
- **Bilingual fields**: All user-facing titles and descriptions MUST use `{ "vi": "...", "en": "..." }`.
- **Generic exercise types**: Prefer built-in generic types (`mcq`, `fill-blank`, `short-answer`, `predict-output`, `essay`, `code`, `audio-response`, `timed-reading`, `listening`, `flashcard`). Only add a custom module to `track.json.modules` if a brand-new interaction UI exists in the frontend registry.
- **Copyright safety**: Never copy copyrighted textbooks, commercial tests, or paywalled content. Author original questions/exercises and **link** to official/reputable external resources in `resources.json`.
- **Realistic time estimates**: Every roadmap task must have an honest `estMinutes` value so the scheduler can fit tasks into the learner's daily budget.

## 3. Validation (Mandatory)
Before committing a new or updated Track Pack:
```powershell
cd companion; uv run studyos validate-tracks ../tracks
```
Fix any schema validation errors before proceeding.
