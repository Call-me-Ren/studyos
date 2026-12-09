# ADR-0001: Local-first PWA with GitHub-based sync

- **Status**: Accepted
- **Date**: 2026-12-09

## Context
The learner wants to study on both a Windows PC and a phone, deploy the app for free on GitHub Pages, keep personal learning data as human-readable files that Antigravity can read and edit, and keep that data private.

GitHub Pages only serves static files, so a central FastAPI server cannot back the phone experience without the PC being on.

## Decision
1. The frontend is a **Next.js static export** deployed on GitHub Pages from the **public** `studyos` repo. It contains no personal data.
2. All domain logic (FSRS scheduling, streaks, XP, roadmap scheduler) runs **in the browser**. Data is stored offline in **IndexedDB (Dexie)**.
3. Personal data lives in a **private** `studyos-data` repo as `.json` / `.md` files validated by JSON Schema. Each device syncs with it via the **GitHub Git Data API** using a fine-grained token scoped only to that repo (Contents read/write). Tokens are stored only on the device.
4. Sync = pull changed blobs since `lastSyncedTree` → record-level merge (last-writer-wins on `updatedAt`, tombstones, conflict copy for Markdown notes) → create blobs/tree/commit → non-force ref update; on `422` retry pull+merge (max 3).
5. On the PC, the data repo is cloned to `./data` (gitignored). The Python **companion** (`studyos` CLI) validates data and runs `git pull --rebase` / commit / push so changes made by Antigravity reach the phone.

## Consequences
- ✅ Works offline on every device; free hosting; data remains plain files with Git history.
- ✅ Antigravity edits data with normal file tools.
- ⚠️ Sync merge logic is the riskiest component → heavy unit tests + mocked GitHub API e2e tests.
- ⚠️ Scheduled reminders are unreliable in PWAs → use Google Calendar / `.ics` for reliable reminders (R6).
- ⚠️ A token in the browser is exposed to XSS → strict CSP, no third-party scripts, minimal token scope.
