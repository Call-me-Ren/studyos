# StudyOS — Personal Learning OS (IELTS · Python · và hơn thế)

> 🇻🇳 Ứng dụng tự học **local-first**, chạy được trên **PC và điện thoại** (PWA, dùng offline), được **Antigravity (Anti)** đồng hành như một learning coach.
> 🇬🇧 A **local-first** self-study PWA for desktop & mobile, coached by **Antigravity (Anti)**.

Live PWA: <https://call-me-ren.github.io/studyos/>

Lộ trình đầu tiên:
- **IELTS**: từ trình độ thực tế (xác định qua Placement Test) → mục tiêu **6.5 – 7.0** (gồm FSRS Vocabulary, Reading/Listening/Writing Practice Studio, Speaking AI & Full 4-Skill Mock Exam).
- **Python**: học lại có hệ thống → chạy code Python trực tiếp trong trình duyệt (Pyodide Web Worker + assertion tests) → tự làm mini-project và tự nâng cấp chính StudyOS.
- **Mở rộng**: mọi môn học mới được thêm dưới dạng **Track Pack** (xem [ADR-0002](docs/adr/0002-track-packs.md)).

---

## Kiến trúc / Architecture

| Thành phần | Vai trò |
|---|---|
| `frontend/` | Next.js (static export) + TypeScript + Tailwind + shadcn/ui, PWA, i18n **VI/EN**. Toàn bộ logic (FSRS, streak, XP, scheduler) chạy trong trình duyệt, lưu IndexedDB, dùng offline. Deploy lên **GitHub Pages**. |
| `companion/` | Python (uv, Pydantic, Typer, FastAPI tùy chọn) chạy trên PC: **nguồn schema duy nhất**, CLI `studyos` (`validate`, `sync`, `report`, `export-schema`). |
| `tracks/` | Track Pack công khai (roadmap template, placement test, tài nguyên, flashcard, bài tập). |
| `schemas/` | JSON Schema sinh tự động từ Pydantic → TypeScript types. |
| `data/` | **Repo private riêng** `studyos-data` (gitignored tại đây). Nguồn sự thật cho dữ liệu cá nhân. App đồng bộ qua GitHub API. |
| `specs/` | Spec cho từng tính năng (spec-driven development). |
| `design-system/` | Design tokens & quy tắc UI (ui-ux-pro-max) — đồng bộ với Figma. |
| `docs/adr/` | Architecture Decision Records. |

```text
PC / Phone PWA ──(GitHub API, token cá nhân)──► studyos-data (private)
      ▲                                              ▲
GitHub Pages (repo studyos, public)        PC: ./data ◄── Anti + studyos CLI
```

Chi tiết: [ADR-0001 Local-first + GitHub Sync](docs/adr/0001-local-first-github-sync.md).

---

## Bắt đầu nhanh / Quick start (Windows)

Yêu cầu: Git, Node.js ≥ 20, Python ≥ 3.12, [uv](https://docs.astral.sh/uv/).

```powershell
# 1. Cài toàn bộ dependencies
./scripts/setup.ps1

# 2. Chạy app dev (http://localhost:3000/studyos)
./scripts/dev.ps1

# 3. Kiểm tra toàn bộ (lint + typecheck + test + build)
./scripts/check.ps1
```

Clone dữ liệu cá nhân (một lần):
```powershell
git clone https://github.com/<username>/studyos-data.git data
```

---

## Tài liệu / Documentation

- [AGENTS.md](AGENTS.md) — chỉ dẫn cho Antigravity (Engineer + Coach)
- [RULE.md](RULE.md) — quy tắc Git, dữ liệu, code, bảo mật
- [PLAN.md](PLAN.md) — release roadmap R0 → R7 & khung lộ trình học
- [INSTRUCTION.md](INSTRUCTION.md) — quy trình học hằng ngày cùng Anti
- [specs/](specs/) — spec tính năng · [docs/adr/](docs/adr/) — quyết định kiến trúc
- [CHANGELOG.md](CHANGELOG.md)

## Giấy phép / License

Code: [MIT](LICENSE). Dữ liệu cá nhân nằm trong repo private riêng, không thuộc repo này.
