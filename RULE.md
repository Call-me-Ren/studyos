# RULE.md — Project & Workflow Rules

Tài liệu này quy định các nguyên tắc bắt buộc cho cả **Người dùng** và **Antigravity (Anti)** khi phát triển phần mềm và quản lý dữ liệu học tập trong dự án này.

---

## 1. Git & CI/CD Rules (Bắt buộc)

1. **Branching Strategy**:
   - Nhánh `main` là nhánh ổn định. Không code trực tiếp tính năng lớn trên `main`.
   - Khi thêm tính năng, sửa lỗi hoặc cập nhật lớn, bắt buộc tạo nhánh mới:
     - `feat/<short-description>` (tính năng mới)
     - `fix/<short-description>` (sửa lỗi)
     - `docs/<short-description>` (tài liệu)
     - `chore/<short-description>` (cấu hình, CI/CD, dọn dẹp)
2. **Commit Messages**:
   - Bắt buộc viết bằng **tiếng Anh** theo chuẩn **Conventional Commits**:
     - `feat(roadmap): add ielts placement test endpoint`
     - `fix(timer): resolve pomodoro reset state bug`
     - `docs(plan): update python week 2 milestones`
     - `chore(ci): configure pytest and eslint workflow`
3. **CI/CD Gates**:
   - Mọi Pull Request / Push lên nhánh chính phải pass toàn bộ checks trong `.github/workflows/ci.yml`:
     - Python: `ruff` (lint/format) + `pytest` (unit/integration tests).
     - Frontend: `eslint` + `tsc --noEmit` (typecheck) + `next build`.
4. **Không commit file rác / bí mật**:
   - Tuyệt đối không commit `.env`, API keys, `*.db` / `*.sqlite`, `node_modules/`, `.venv/`, `.next/`.

---

## 2. Data & Source of Truth Rules

1. **Hybrid Storage**:
   - Mọi dữ liệu học tập cốt lõi (lộ trình, mục tiêu, nhật ký học, ghi chú, bộ thẻ flashcard, bài tập) phải được lưu dưới dạng **Markdown (`.md`)** hoặc **JSON (`.json`)** trong thư mục `data/`.
   - **SQLite** chỉ đóng vai trò cache/index cục bộ để truy vấn nhanh; có thể xóa và tái tạo (rebuild) bất cứ lúc nào từ `data/`.
2. **Không làm mất dữ liệu học**:
   - Khi Anti chỉnh sửa lộ trình hoặc cập nhật tiến độ, phải giữ nguyên lịch sử học tập đã hoàn thành (`logs/`, `archive/`), không ghi đè mất dấu vết.

---

## 3. Code & UI/UX Standards

1. **Backend (Python FastAPI)**:
   - Tuân thủ PEP 8, sử dụng type hints đầy đủ, Pydantic schemas cho request/response.
   - Viết unit test với `pytest` cho mọi business logic và API endpoint mới.
2. **Frontend (Next.js / TypeScript / Tailwind)**:
   - Không dùng `any` bừa bãi; bật strict TypeScript.
   - Giao diện phải sạch, thân thiện, hỗ trợ **song ngữ VI / EN** (không hardcode text hiển thị trực tiếp trong component mà tách qua dictionary/i18n).
   - Ưu tiên trải nghiệm người học: ít gây xao nhãng, rõ tiến độ, responsive trên desktop & tablet.
3. **Sử dụng UI/UX Skills**:
   - Khi thiết kế hoặc sửa giao diện mới, Anti cần tham khảo các skill giao diện sẵn có (`ui-ux-pro-max`, `ui-styling`, `design`) để đảm bảo tính thẩm mỹ và khả năng sử dụng.

---

## 4. Learning Coaching Rules (Dành cho Anti)

1. **Không làm hộ bài tập**: Khi hỗ trợ học Python hoặc IELTS, Anti giải thích tư duy, gợi ý từng bước, chỉ đưa lời giải mẫu sau khi người học đã thử hoặc yêu cầu xem đáp án để đối chiếu.
2. **Đánh giá trung thực & có căn cứ**: Khi chấm IELTS Writing/Speaking hoặc review code Python, chỉ rõ lỗi sai, giải thích vì sao sai và cách sửa cụ thể.
3. **Cập nhật tiến độ thực tế**: Chỉ đánh dấu hoàn thành milestone khi có log học tập hoặc bài thực hành tương ứng.
