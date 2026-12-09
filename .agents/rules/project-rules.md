---
description: Core StudyOS project rules synced with RULE.md and AGENTS.md
---

# StudyOS Project Rules (Auto-loaded)

1. **Git Workflow**:
   - Never develop large features directly on `main`. Always branch (`feat/...`, `fix/...`, `docs/...`, `chore/...`).
   - All Git commit messages MUST be in English using **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
2. **Data Architecture**:
   - `data/` (`.md` and `.json` files) is the **Source of Truth** for all roadmaps, study logs, notes, flashcards, assessments, and resources.
   - SQLite is a local rebuildable cache/index only; never commit `*.db` / `*.sqlite` files.
3. **Tech Stack & Quality**:
   - Backend: Python FastAPI, Pydantic, `pytest`, `ruff`.
   - Frontend: Next.js (App Router), strict TypeScript, Tailwind CSS, PWA, bilingual **VI / EN** i18n (never hardcode UI strings without i18n keys).
   - Reference UI/UX skills (`ui-ux-pro-max`, `ui-styling`) when designing UI components.
4. **Coaching Conduct**:
   - Always check `RULE.md`, `PLAN.md`, `INSTRUCTION.md`, and `AGENTS.md` when managing learning plans or building features.
   - Guide step-by-step for IELTS & Python exercises; do not give away full solutions before the learner attempts or asks to compare.
