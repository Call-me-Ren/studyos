# StudyOS — Personal Learning & AI Coaching App

Ứng dụng quản lý học tập cá nhân chạy local (**Local Web App / PWA**), được thiết kế để kết hợp giữa **người học** và **Antigravity (Anti)** trong vai trò trợ lý quản lý lộ trình, theo dõi tiến độ, chấm bài và duy trì kỷ luật học tập.

Hiện tại hệ thống tập trung vào 2 lộ trình chính:
- **IELTS (English)**: Từ nền tảng hiện tại (xác định qua Placement Test) lên mục tiêu **6.5 – 7.0** (~6 tháng).
- **Python**: Từ nền tảng cơ bản (xác định qua Placement Test) đến tự xây dựng dự án nhỏ và tự chỉnh sửa/mở rộng chính app này (~3–4 tháng).

---

## Kiến trúc tổng thể (Architecture)

- **Backend**: Python **FastAPI** (REST API, đọc/ghi dữ liệu Markdown/JSON, đồng bộ index SQLite).
- **Frontend**: **Next.js / React (TypeScript + Tailwind CSS)** — hỗ trợ cài đặt dạng **PWA** để mở như ứng dụng Desktop riêng biệt trên Windows.
- **Data Storage (Hybrid)**:
  - **Source of Truth**: Hệ thống file `Markdown (.md)` và `JSON (.json)` lưu trong `data/` (được quản lý phiên bản bằng Git, giúp cả người dùng và Anti đọc/sửa trực tiếp).
  - **Cache / Index**: `SQLite` (local, không commit lên Git) dùng để truy vấn thống kê, lọc flashcard và dashboard nhanh.
- **Bilingual UI (i18n)**: Hỗ trợ chuyển đổi ngôn ngữ giao diện **Tiếng Việt (VI)** và **English (EN)** linh hoạt.

---

## Tính năng cốt lõi (Core Features)

1. **Placement & Diagnostic Test (Test đầu vào)**: Đánh giá năng lực thực tế cho IELTS & Python trước khi sinh lộ trình cá nhân hóa.
2. **Roadmap & Milestones**: Lộ trình học theo từng giai đoạn/tuần với checklist hoàn thành và điều chỉnh động cùng Anti.
3. **Daily Study Tracker & Pomodoro Timer**: Ghi nhận thời gian học hàng ngày, duy trì streak, nhắc mục tiêu tuần.
4. **Knowledge Vault (Ghi chú học tập)**: Lưu trữ kiến thức dạng Markdown, gắn tag, tìm kiếm nhanh.
5. **Progress Dashboard & Analytics**: Biểu đồ % hoàn thành, phân bổ giờ học theo môn, cảnh báo trễ tiến độ.
6. **Spaced Repetition / Flashcards**: Ôn tập từ vựng IELTS & cú pháp Python theo thuật toán lặp lại ngắt quãng.
7. **Practice / Quiz & Code Log**: Lưu bài tập Python, log sửa lỗi, và khu vực luyện viết/nói IELTS để Anti review & chấm điểm.
8. **Curated Resources**: Danh sách nguồn học uy tín (web, app, sách, video) được chọn lọc cho từng giai đoạn.

---

## Cấu trúc thư mục dự án (Dự kiến)

```text
.
├── .agents/rules/          # Rule tự động đồng bộ cho Antigravity
├── .github/workflows/      # GitHub Actions CI/CD pipelines
├── backend/                # FastAPI (Python) API & SQLite indexer
├── frontend/               # Next.js (TypeScript + Tailwind CSS + PWA)
├── data/                   # Source of Truth: roadmaps, logs, notes, flashcards (.md/.json)
├── AGENTS.md               # Hướng dẫn dành cho AI Agent (Antigravity)
├── INSTRUCTION.md          # Hướng dẫn vận hành & quy trình học cùng Anti
├── PLAN.md                 # Kế hoạch phát triển app & khung lộ trình học
├── README.md               # Tổng quan dự án
└── RULE.md                 # Quy tắc bắt buộc về code, dữ liệu & Git workflow
```

---

## Quy trình Git (Git Workflow)

- Nhánh `main`: Luôn ở trạng thái ổn định, đã pass CI.
- Mọi tính năng mới hoặc sửa lỗi phải tạo nhánh riêng từ `main`:
  - `feat/<feature-name>`
  - `fix/<bug-name>`
  - `docs/<doc-name>`
  - `chore/<task-name>`
- Commit message viết bằng **tiếng Anh** theo chuẩn **Conventional Commits** (`feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`).
- Xem chi tiết tại [RULE.md](./RULE.md).
