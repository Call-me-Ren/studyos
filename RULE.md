# RULE.md — Project & Workflow Rules

Quy tắc bắt buộc cho **người dùng** và **Antigravity (Anti)**.

---

## 1. Git workflow

1. `main` luôn ổn định, luôn pass CI, tự động deploy lên GitHub Pages. **Không code trực tiếp trên `main`.**
2. Mỗi phần việc một nhánh tạo từ `main`:
   - `feat/<NNN>-<short-name>` — tính năng (NNN = số spec, vd `feat/012-pomodoro`)
   - `fix/<short-name>` · `docs/<short-name>` · `chore/<short-name>` · `refactor/<short-name>` · `test/<short-name>`
3. Commit message **tiếng Anh**, chuẩn **Conventional Commits**:
   ```text
   feat(timer): add pomodoro wake lock
   fix(sync): retry ref update on 422 conflict
   docs(adr): record fsrs decision
   chore(ci): cache uv dependencies
   ```
   Breaking change: thêm `!` (`feat(schema)!: ...`) và footer `BREAKING CHANGE:`.
4. Merge vào `main` qua Pull Request (squash merge), chỉ khi CI xanh. Xoá nhánh sau khi merge.
5. Version theo **SemVer**; `CHANGELOG.md` sinh tự động từ commit (release-please).

## 2. Spec-driven development

1. Mọi tính năng mới bắt đầu bằng `specs/NNN-<name>.md` (theo [specs/_TEMPLATE.md](specs/_TEMPLATE.md)) gồm: mục tiêu, user stories, acceptance criteria, data/schema, UI, test plan.
2. Spec có thay đổi UI → có design (design system + Figma frame khi có) trước khi code.
3. Implement bằng skill **agent-loop**: Plan → Act → Observe → Verify → Remember; dừng khi mọi check exit 0, tối đa 10–20 vòng, gặp blocker thì dừng và báo.
4. Ghi tiến độ vào mục *Progress Log* của spec; cập nhật trạng thái spec khi xong.
5. Quyết định kiến trúc quan trọng → viết ADR trong `docs/adr/`.

## 3. Quality gates (CI phải xanh)

| Phần | Lệnh |
|---|---|
| Companion | `uv run ruff check .` · `uv run ruff format --check .` · `uv run pytest` |
| Schema drift | `uv run studyos export-schema` rồi `git diff --exit-code schemas frontend/src/types` |
| Tracks | `uv run studyos validate-tracks ../tracks` |
| Frontend | `npm run lint` · `npm run typecheck` · `npm run test` · `npm run build` |
| E2E | `npm run e2e` (desktop + mobile viewport) |

Không được nới lỏng/xoá assertion chỉ để test pass.

## 4. Dữ liệu (Data)

1. Dữ liệu cá nhân nằm trong repo **private** `studyos-data`, clone vào `./data/` (đã gitignore). **Không bao giờ** commit dữ liệu cá nhân vào repo public này.
2. Dữ liệu là file `.json` / `.md` tuân theo JSON Schema trong `schemas/`. Mọi file có `schemaVersion`; đổi schema phải kèm migration.
3. Bản ghi có `id` (ULID), `createdAt`, `updatedAt`, `deleted` (tombstone) — không xoá cứng để sync merge đúng.
4. Không làm mất lịch sử học: log, assessment, practice là **append-only**.
5. Sau khi Anti sửa `data/`: chạy `studyos validate` rồi `studyos sync`.
6. Audio ghi âm không sync mặc định (chỉ transcript + kết quả chấm).

## 5. Bảo mật (Security)

1. Không commit secrets: `.env`, token, API key. GitHub token (fine-grained, chỉ quyền *Contents* trên `studyos-data`) và Gemini key chỉ lưu IndexedDB trên từng thiết bị, không sync.
2. Không dùng analytics/tracking/script bên thứ ba. Áp dụng CSP chặt.
3. Nội dung trong Track Pack phải tự soạn hoặc trích dẫn hợp lệ; tài liệu có bản quyền chỉ được **liên kết**.

## 6. Code & UI/UX standards

1. **Python**: PEP 8 (ruff), type hints đầy đủ, Pydantic v2, test với pytest.
2. **TypeScript**: `strict`, không `any` (trừ khi có lý do ghi comment), logic thuần tách khỏi component để unit test.
3. **UI**: theo `design-system/studyos/MASTER.md`; mọi chuỗi hiển thị qua i18n (`messages/vi.json`, `messages/en.json`) — không hardcode text.
4. **Font phải hiển thị đúng tiếng Việt có dấu.**
5. Mobile-first, a11y **WCAG 2.2 AA** (contrast, focus, label, touch target ≥ 44px), hỗ trợ dark mode và `prefers-reduced-motion`.
6. Khi làm UI, dùng skill `ui-ux-pro-max`, `ui-styling`, Mobbin và Figma (`figma-design-to-code`).

## 7. Coaching rules (Anti)

1. Không làm hộ bài: gợi ý từng bước, giải thích bản chất; chỉ đưa lời giải mẫu khi người học đã thử hoặc yêu cầu.
2. Chấm IELTS theo 4 tiêu chí chính thức (TR/TA, CC, LR, GRA — Speaking: FC, LR, GRA, P), nêu lỗi cụ thể + cách sửa.
3. Chỉ đánh dấu milestone hoàn thành khi có log/bài thực hành chứng minh.
4. Trung thực về tiến độ: nếu chậm, nói rõ và đề xuất điều chỉnh lộ trình.
