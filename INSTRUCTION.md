# INSTRUCTION.md — Hướng dẫn vận hành & Học tập cùng Anti

Tài liệu này hướng dẫn cách phối hợp giữa **bạn** và **Antigravity (Anti)** để vận hành ứng dụng StudyOS và duy trì việc học hiệu quả.

---

## 1. Quy trình bắt đầu (Onboarding)

1. **Làm Placement Test (Test đầu vào)**:
   - Mở phiên làm việc với Anti và yêu cầu: *"Bắt đầu Placement Test IELTS"* hoặc *"Bắt đầu Placement Test Python"*.
   - Anti sẽ đưa ra bài kiểm tra ngắn theo cấp độ, chấm điểm và lưu kết quả vào `data/assessments/`.
   - Dựa trên kết quả, Anti cập nhật lộ trình cá nhân hóa vào `data/roadmaps/`.

2. **Chọn nguồn học tham khảo**:
   - Kiểm tra mục **Curated Resources** trong app (hoặc `data/resources/`) để chọn sách, web, video phù hợp với giai đoạn hiện tại.

---

## 2. Quy trình học hàng ngày (Daily Workflow)

1. **Mở app & xem mục tiêu hôm nay**:
   - Kiểm tra Dashboard xem milestone tuần này là gì và số thẻ Flashcard cần ôn tập hôm nay.
2. **Học tập với Pomodoro Timer**:
   - Bật timer trên app (mặc định 25 phút học / 5 phút nghỉ hoặc tùy chỉnh).
   - Khi kết thúc phiên học, lưu **Study Log** (môn học, nội dung đã học, thời lượng, ghi chú ngắn).
3. **Ghi chú vào Knowledge Vault**:
   - Với mỗi kiến thức mới (ngữ pháp IELTS, cấu trúc câu, hoặc khái niệm Python), viết tóm tắt ngắn bằng ngôn ngữ của chính bạn vào `Notes`.
4. **Thực hành & Nhờ Anti review**:
   - **IELTS**: Viết bài Task 1/Task 2 hoặc note lại câu trả lời Speaking -> nhờ Anti chấm theo tiêu chí IELTS và chỉ ra lỗi sai.
   - **Python**: Làm bài tập code -> nhờ Anti review code (tính đúng đắn, clean code, cách tối ưu) và gợi ý test case.

---

## 3. Quy trình kiểm tra tiến độ (Weekly Review)

Cuối mỗi tuần (hoặc bất kỳ khi nào bạn gọi lệnh *"Review tiến độ tuần này"*):
- Anti đọc toàn bộ `data/logs/` và `data/roadmaps/` trong tuần.
- Tổng kết số giờ học thực tế so với mục tiêu.
- Đánh dấu các milestone đã hoàn thành hoặc đề xuất điều chỉnh lộ trình nếu bạn bị chậm/vượt tiến độ.

---

## 4. Quy trình phát triển code & Git (Khi nâng cấp App)

Khi bạn hoặc Anti thêm tính năng mới cho StudyOS:
1. Kiểm tra `PLAN.md` và `RULE.md`.
2. Tạo nhánh mới từ `main`:
   ```bash
   git checkout -b feat/ten-tinh-nang
   ```
3. Code + viết test (`pytest` cho backend, `tsc`/`eslint` cho frontend).
4. Chạy kiểm tra local trước khi commit:
   - Backend: `ruff check .` và `pytest`
   - Frontend: `npm run lint`, `npx tsc --noEmit`, `npm run build`
5. Commit theo chuẩn Conventional Commits (tiếng Anh) và push tạo Pull Request để GitHub Actions CI xác nhận xanh toàn bộ.
