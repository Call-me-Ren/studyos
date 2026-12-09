# Spec 001 — Design System & Figma Screens (R1)

- **Status**: Ready for Review
- **Release**: R1
- **Branch**: `feat/001-r1-figma-design`
- **Owner**: Anti
- **Related**: `design-system/studyos/MASTER.md`, ADR-0001, ADR-0002, ADR-0003, [Figma File](https://www.figma.com/design/qaz8U2D7M0JPldpzzEWYsA)

## 1. Goal
Research proven learning/productivity UI patterns on Mobbin, build a Figma Design Library (variables for Light/Dark modes + Track colors, typography styles, core reusable components), and design the 8 core StudyOS screens (Desktop `1440×900` + Mobile `390×844`) for user review before R2 implementation.

## 2. User stories
- As the learner, I can review all 8 core StudyOS screens in Figma on both desktop and mobile viewports before coding R2–R6.
- As an engineer, every screen uses consistent variables, typography, spacing, and reusable components matching `design-system/studyos/MASTER.md`.

## 3. Acceptance criteria
- [ ] AC1 — Mobbin references skipped (Mobbin MCP returned paid-plan gate; designed from `MASTER.md` + `ui-ux-pro-max`).
- [x] AC2 — Figma file `StudyOS — Design System & Screens` (`qaz8U2D7M0JPldpzzEWYsA`) created with 3 Starter-plan pages (`01 Foundations & Components`, `02 Desktop (1440px)`, `03 Mobile (390px)`).
- [x] AC3 — Variable collections (`Primitives`, `Color` with Light + `dark/*` tokens due to Starter 1-mode cap, `Layout` spacing & radii) + 8 text styles + `Shadow/SM` with explicit scopes and WEB `var(--...)` code syntax.
- [x] AC4 — 6 reusable components (`Button` 6 variants, `Badge` 5 variants, `StatCard`, `TaskRow`, `SidebarNav`, `MobileBottomBar`) built with Auto Layout and variable bindings.
- [x] AC5 — All 8 core screens built on both Desktop (`1440×900`) and Mobile (`390×844` with 5-tab bottom nav).
- [x] AC6 — Visual inspection via `get_screenshot` on Foundations, SidebarNav, Today Desktop, Dashboard Desktop, Practice Desktop, Today Mobile; text wrapping bug fixed and re-verified on Desktop Today & Practice (final 2 mobile post-fix screenshots hit Starter MCP call quota).

## 4. Data & schema
No schema changes in R1 (design & placement test prep only).

## 5. UI / UX
Follows `design-system/studyos/MASTER.md`: `Be Vietnam Pro` + `JetBrains Mono`, Light/Dark modes, WCAG 2.2 AA contrast, `>= 44px` mobile touch targets.

## 6. Technical design
- Figma MCP tools (`whoami`, `create_new_file`, `create_session`, `get_libraries`, `search_design_system`, `use_figma`, `get_screenshot`).
- State ledger saved to `<Artifact>/scratch/figma-r1-state.json` to ensure resumability across calls.

## 7. Test plan
- Visual inspection of every Figma page/frame via `node.screenshot()` / `get_screenshot`.
- Verify variable bindings, scopes, and code syntax programmatically via read-only `use_figma` audit.

## 8. Out of scope
Frontend feature implementation (starts in R2 after user approves Figma).

## 9. Progress log (agent-loop)
| Iter | Mục tiêu | Kết quả verify |
|---|---|---|
| 01 | Spec + Figma file (`qaz8U2D7M0JPldpzzEWYsA`) + Tokens + 6 Components | Created 3 pages, 3 variable collections, 8 text styles, 6 components; inspected `1:94` & `1:157` |
| 02 | Build 8 Desktop + 8 Mobile screens | Built all 16 frames (`2:2..2:949`); visual review caught 2 clipped multiline texts |
| 03 | Fix multiline `textAutoResize=HEIGHT` & `layoutSizingVertical=HUG` | Fixed 22 desktop + 14 mobile text nodes; re-verified `2:2` & `2:576` cleanly |
