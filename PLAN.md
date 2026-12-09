# PLAN.md — Development & Learning Roadmap

Tài liệu này gồm 2 phần:
- **Phần A**: Kế hoạch xây dựng ứng dụng **StudyOS** (theo từng Phase).
- **Phần B**: Khung lộ trình học **IELTS** và **Python** (sẽ được hiệu chỉnh sau Placement Test).

---

## Phần A: Kế hoạch phát triển ứng dụng (App Roadmap)

### Phase 0: Foundation, Docs & Git/CI (Hiện tại)
- [x] Khởi tạo Git repository (`main`) và `.gitignore`
- [x] Thiết lập bộ tài liệu: `README.md`, `RULE.md`, `PLAN.md`, `INSTRUCTION.md`, `AGENTS.md`
- [x] Đồng bộ rule vào `.agents/rules/` cho Antigravity
- [x] Thiết lập GitHub Actions CI/CD (`.github/workflows/ci.yml`)

### Phase 1: Data Schema & Placement Tests
- [ ] Thiết kế cấu trúc thư mục `data/` (`subjects/`, `roadmaps/`, `logs/`, `notes/`, `flashcards/`, `resources/`, `assessments/`)
- [ ] Xây dựng bộ **Placement Test đầu vào** cho IELTS (Grammar, Vocab, Reading, Writing prompt) và Python (Logic, Basics, Problem-solving)
- [ ] Tổng hợp danh sách **Curated Learning Resources** uy tín (Web, App, Sách, Kênh YouTube) cho cả 2 môn

### Phase 2: Backend (FastAPI + SQLite Indexer)
- [ ] Khởi tạo project FastAPI trong `backend/` + `pytest` + `ruff`
- [ ] Xây dựng Sync Engine: đọc `data/*.md, *.json` -> index vào SQLite
- [ ] API Endpoints:
  - `/api/dashboard` (thống kê tổng quan, streak, cảnh báo tiến độ)
  - `/api/roadmaps` (xem & cập nhật milestone)
  - `/api/study-logs` (Pomodoro & nhật ký học hàng ngày)
  - `/api/notes` (Knowledge Vault CRUD Markdown)
  - `/api/flashcards` (Spaced Repetition — SM-2 algorithm)
  - `/api/practice` (Code Log & IELTS Writing/Quiz)
  - `/api/resources` (Nguồn học tham khảo)

### Phase 3: Frontend (Next.js + Tailwind + i18n + PWA)
- [ ] Khởi tạo Next.js (TypeScript + Tailwind CSS) trong `frontend/`
- [ ] Thiết kế UI/UX thân thiện (áp dụng `ui-ux-pro-max` & `ui-styling`), hỗ trợ Dark/Light mode
- [ ] Tích hợp hệ thống **i18n (VI / EN)** cho phép chuyển đổi ngôn ngữ toàn app
- [ ] Xây dựng các màn hình chính:
  - Dashboard & Progress Analytics
  - Placement Test & Roadmap View
  - Study Timer (Pomodoro) & Daily Log
  - Knowledge Vault (Markdown Editor & Viewer)
  - Flashcards (Spaced Repetition)
  - Practice Hub (Python Code Log + IELTS Review) & Resources Library
- [ ] Cấu hình PWA manifest để cài đặt mở như Desktop App trên Windows

### Phase 4: Verification, Testing & Release v1.0
- [ ] Hoàn thiện unit tests (backend) và build/lint checks (frontend)
- [ ] Chạy thử nghiệm thực tế phiên học đầu tiên cùng Anti
- [ ] Đóng gói hướng dẫn chạy local 1-click (script khởi động backend + frontend)

---

## Phần B: Khung lộ trình học tập (Learning Tracks)

> **Lưu ý**: Sau khi hoàn thành **Placement Test**, Anti sẽ điều chỉnh điểm xuất phát và thời lượng từng giai đoạn cho sát với trình độ thực tế của bạn.

### Track 1: IELTS (Mục tiêu: Nền tảng -> 6.5–7.0 trong ~6 tháng)
1. **Giai đoạn 1 — Foundation (Tháng 1–2)**:
   - Củng cố phát âm (IPA), ngữ pháp cốt lõi (thì, câu phức, mệnh đề quan hệ, bị động).
   - Xây dựng vốn từ vựng nền tảng theo chủ đề thông dụng (15–20 từ/ngày qua Spaced Repetition).
   - Làm quen kỹ năng Nghe/Đọc cơ bản (nghe chép chính tả, đọc hiểu ý chính).
2. **Giai đoạn 2 — Skill Building (Tháng 3–4)**:
   - Phân tích cấu trúc đề thi IELTS (Listening Part 1–4, Reading Academic).
   - Luyện viết câu học thuật, Task 1 (mô tả biểu đồ) và Task 2 (bố cục đoạn văn).
   - Luyện Speaking Part 1 & Part 2 (mở rộng ý, phát âm tự nhiên).
3. **Giai đoạn 3 — Exam Mastery & Mock Tests (Tháng 5–6)**:
   - Giải đề Cambridge chính thống theo thời gian thực.
   - Anti chấm & sửa chi tiết bài Writing/Speaking theo 4 tiêu chí chấm điểm IELTS.
   - Tập trung khắc phục điểm yếu qua Analytics Dashboard.

### Track 2: Python (Mục tiêu: Cơ bản -> Mini-project & Tự sửa app trong ~3–4 tháng)
1. **Giai đoạn 1 — Core Fundamentals (Tuần 1–4)**:
   - Biến, kiểu dữ liệu, toán tử, câu điều kiện (`if/elif/else`), vòng lặp (`for`, `while`).
   - Hàm (Functions), phạm vi biến, cấu trúc dữ liệu (`list`, `tuple`, `dict`, `set`).
2. **Giai đoạn 2 — Practical Python & OOP (Tuần 5–8)**:
   - Đọc/ghi file (`.txt`, `.json`, `.csv`, `.md`), xử lý ngoại lệ (`try/except`).
   - Lập trình hướng đối tượng (OOP: Class, Object, Inheritance).
   - Môi trường ảo (`venv`), quản lý thư viện (`pip`), viết test cơ bản với `pytest`.
3. **Giai đoạn 3 — Web Backend & Real Project (Tuần 9–14)**:
   - Làm việc với API (`requests`, HTTP, JSON).
   - Làm quen **FastAPI** và **SQLite** — hiểu cách hoạt động của chính backend StudyOS.
   - Thực hành đọc code, tạo nhánh Git mới và tự thêm 1 tính năng nhỏ vào app cùng Anti.
