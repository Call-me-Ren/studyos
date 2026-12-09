# Changelog

All notable changes to this project are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses [Semantic Versioning](https://semver.org/). Entries are generated from Conventional Commits by release-please.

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
