# INSTRUCTION.md — Hướng dẫn học & vận hành cùng Anti

## 1. Thiết lập lần đầu

1. Mở app: `https://call-me-ren.github.io/studyos/` (hoặc `./scripts/dev.ps1` trên PC).
2. **Cài như app**: Edge/Chrome → menu → *Install StudyOS* (PC) · trên điện thoại: *Thêm vào màn hình chính*.
3. **Onboarding**: chọn ngôn ngữ (VI/EN), mục tiêu, thời gian học/ngày, các track.
4. **Kết nối đồng bộ** (Settings → Sync): tạo GitHub *fine-grained token* chỉ cho repo `studyos-data`, quyền **Contents: Read and write**, dán vào app. Làm trên từng thiết bị.
5. **Gemini AI (tùy chọn)** (Settings → Gemini AI): dán Gemini API key cá nhân (chỉ lưu IndexedDB cục bộ) để dùng chấm Writing 4 tiêu chí, Speaking AI Studio, sinh Flashcard từ Notes và Gia sư AI.
6. **Lịch học** (Settings → Calendar): xuất file `.ics` hoặc thêm trực tiếp vào Google Calendar + bật thông báo trình duyệt.
7. **Placement Test & Mock Exam** cho từng track (trong app, hoặc nói với Anti: *"Bắt đầu placement test IELTS"*). Kết quả sinh roadmap cá nhân.

## 2. Mỗi ngày

1. Mở tab **Hôm nay**: xem task được xếp sẵn theo thời gian bạn có + số flashcard đến hạn.
2. Bấm **Bắt đầu** một task → Pomodoro chạy (mặc định 25/5) → kết thúc thì ghi chú ngắn; log được tạo tự động.
3. Kiến thức mới → ghi vào **Notes** bằng lời của bạn.
4. **Ôn flashcard** đến hạn (FSRS tự xếp lịch).
5. Thực hành:
   - IELTS Writing/Speaking → nhờ Anti (hoặc AI trong app khi có Gemini key) chấm theo band descriptors.
   - Python → làm bài trong Practice Hub (chạy code ngay trong trình duyệt), nhờ Anti review.
6. App tự đồng bộ; trên PC, sau khi Anti sửa dữ liệu, chạy `studyos sync`.

## 3. Mỗi tuần

- Chủ nhật: Anti tạo **báo cáo tuần** (`data/reports/weekly/YYYY-Www.md`) và gửi Gmail (từ R6).
- Nói *"Review tiến độ tuần này"* để Anti so sánh kế hoạch với thực tế, đề xuất điều chỉnh roadmap.

## 4. Câu lệnh thường dùng với Anti

| Bạn nói | Anti làm |
|---|---|
| "Check-in hôm nay" | Đọc log + roadmap, gợi ý việc hôm nay, nhắc flashcard |
| "Bắt đầu placement test Python/IELTS" | Tổ chức test, chấm, lưu `data/assessments/`, cập nhật roadmap |
| "Chấm bài Writing này" | Chấm 4 tiêu chí, chỉ lỗi + bản sửa gợi ý, lưu `data/practice/` |
| "Review code này" | Review đúng/sai, clean code, test case |
| "Thêm môn <X>" | Dùng skill `studyos-track-author` tạo Track Pack mới |
| "Làm tính năng <Y>" | Dùng skill `studyos-feature`: spec → design → agent-loop → PR |

## 5. Lệnh cho người phát triển

```powershell
./scripts/setup.ps1     # cài dependencies (uv + npm)
./scripts/dev.ps1       # chạy frontend dev server
./scripts/check.ps1     # lint + typecheck + test + build (giống CI)
cd companion; uv run studyos --help
```

Quy trình Git: tạo nhánh `feat/NNN-name` → code + test → commit Conventional Commits (tiếng Anh) → push → PR → CI xanh → squash merge. Xem [RULE.md](RULE.md).
