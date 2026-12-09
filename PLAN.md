# PLAN.md — Release Roadmap & Learning Tracks

- **Phần A**: Kế hoạch phát triển StudyOS theo release (R0 → R7).
- **Phần B**: Khung lộ trình học IELTS & Python (cá nhân hoá sau Placement Test).

Chi tiết kỹ thuật: `implementation_plan.md` (bản duyệt) · quyết định kiến trúc: [docs/adr/](docs/adr/) · spec: [specs/](specs/).

---

## Phần A — Release Roadmap

| Release | Phiên bản | Nội dung chính | Trạng thái |
|---|---|---|---|
| R0 Foundation | — | Docs, ADR, specs, Anti skills, scaffold frontend/companion/tracks, CI + Pages, design system | ✅ Done |
| R1 Design | — | Mobbin research, Figma library (tokens/components), 8 màn chính desktop + mobile | ✅ Done |
| R2 MVP | v0.1.0 | Track engine, Placement Test, Roadmap, Today + Pomodoro + Log, Dashboard, XP/streak/heatmap, i18n, PWA, GitHub Sync, Onboarding | ✅ Done |
| R3 | v0.2.0 | Flashcards (FSRS), Knowledge Vault, Ctrl+K, import/export CSV, backup zip, Anki `.apkg` (companion) | ✅ Done |
| R4 | v0.3.0 | Practice Hub: Pyodide runner + bài có test; IELTS Reading/Listening có giờ; Writing editor | ✅ Done |
| R5 | v0.4.0 | AI (Gemini): chấm Writing, Speaking (ghi âm → transcribe → chấm), sinh quiz/flashcard, Tutor chat | ✅ Done |
| R6 | v0.5.0 | Google Calendar + `.ics`, thông báo PWA, báo cáo tuần Gmail (Anti `/schedule`), Mock Test full | ✅ Done |
| R7 | v1.0.0 | a11y WCAG AA, Lighthouse ≥ 90, empty/error states, phím tắt, docs người dùng | ✅ Done |

### Điểm dừng cần người dùng duyệt
1. Sau R0: docs + design system.
2. Sau R1: thiết kế Figma.
3. Sau R2: dùng thử MVP thực tế ~1 tuần.
4. R5 cần Gemini API key · R6 cần kết nối Google Calendar.

### R0 Foundation — checklist
- [x] Git repo, `.gitignore`, docs ban đầu
- [x] Docs cập nhật theo kiến trúc local-first + 2 repo
- [x] ADR 0001–0003, `specs/_TEMPLATE.md`, `specs/000-foundation.md`
- [x] Anti project skills: `studyos-coach`, `studyos-track-author`, `studyos-feature`
- [x] `companion/` (uv, Pydantic schemas, CLI `studyos`)
- [x] `tracks/ielts`, `tracks/python` (track.json + resources.json)
- [x] `design-system/studyos/MASTER.md`
- [x] `frontend/` (Next.js static export, Tailwind, i18n VI/EN, theme, Vitest, Playwright)
- [x] CI (`ci.yml`) + deploy GitHub Pages (`deploy-pages.yml`)
- [x] Repo GitHub `studyos` (public) + `studyos-data` (private) & CI xanh trên GitHub

---

## Phần B — Learning Tracks

> Sau **Placement Test**, roadmap cá nhân hoá được lưu ở `data/roadmaps/<track>.json`; template công khai ở `tracks/<track>/roadmap.template.json`. Ngân sách thời gian: **60–90 phút/ngày** + chế độ thích ứng theo log thực tế.

### Track IELTS — mục tiêu 6.5–7.0
1. **Foundation** — phát âm (IPA), ngữ pháp cốt lõi (thì, câu phức, mệnh đề quan hệ, bị động), từ vựng chủ đề + Academic Word List qua FSRS, nghe chép chính tả, đọc ý chính.
2. **Skill Building** — dạng câu hỏi Listening/Reading, Writing Task 1 (biểu đồ) & Task 2 (lập luận), Speaking Part 1–3.
3. **Exam Mastery** — đề Cambridge bấm giờ, chấm Writing/Speaking theo band descriptors, sửa điểm yếu theo analytics.

> ⚠️ Với 60–90 phút/ngày, thời gian thực tế có thể là 6–10 tháng tuỳ điểm xuất phát; app luôn hiển thị ngày dự kiến trung thực.

### Track Python — từ nền tảng đến tự nâng cấp StudyOS
1. **Core** — biến, kiểu dữ liệu, điều kiện, vòng lặp, hàm, list/tuple/dict/set, comprehension.
2. **Practical** — file (txt/json/csv/md), exceptions, modules, venv/uv, OOP, `pytest`, Git cơ bản.
3. **Real projects** — HTTP/JSON với `requests`, Pydantic, Typer CLI, FastAPI, SQLite → đóng góp tính năng vào `companion/` của StudyOS qua đúng Git workflow.
