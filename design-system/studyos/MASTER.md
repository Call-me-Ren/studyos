# Design System Master File — StudyOS

> **LOGIC:** When building a specific page, first check `design-system/studyos/pages/[page-name].md`.
> If that file exists, its rules **override** this Master file.
> If not, strictly follow the rules below.

---

**Project:** StudyOS
**Generated:** 2026-12-09 (via `ui-ux-pro-max`, refined for Vietnamese typography & Light/Dark learning workspace)
**Category:** Focused Learning & Productivity PWA (Desktop + Mobile)

---

## Global Rules

### Color Palette (Light & Dark Mode)

| Role | Light Mode | Dark Mode | CSS Variable |
|---|---|---|---|
| Background | `#F8FAFC` | `#0B1120` | `--color-background` |
| Foreground | `#0F172A` | `#F8FAFC` | `--color-foreground` |
| Card | `#FFFFFF` | `#111827` | `--color-card` |
| Card Foreground | `#0F172A` | `#F8FAFC` | `--color-card-foreground` |
| Muted | `#F1F5F9` | `#1E293B` | `--color-muted` |
| Muted Foreground | `#475569` | `#94A3B8` | `--color-muted-foreground` |
| Border | `#E2E8F0` | `#1E293B` | `--color-border` |
| Primary | `#4F46E5` | `#6366F1` | `--color-primary` |
| On Primary | `#FFFFFF` | `#FFFFFF` | `--color-on-primary` |
| Secondary | `#EEF2FF` | `#1E1B4B` | `--color-secondary` |
| On Secondary | `#312E81` | `#E0E7FF` | `--color-on-secondary` |
| Accent / Streak | `#EA580C` | `#F97316` | `--color-accent` |
| On Accent | `#FFFFFF` | `#0F172A` | `--color-on-accent` |
| Success | `#16A34A` | `#22C55E` | `--color-success` |
| Warning | `#D97706` | `#F59E0B` | `--color-warning` |
| Destructive | `#DC2626` | `#EF4444` | `--color-destructive` |
| Ring (Focus) | `#4F46E5` | `#818CF8` | `--color-ring` |

### Track Accent Tokens
- **IELTS Academic**: `#0F766E` (`--track-ielts`), soft tint `#CCFBF1` / `#134E4A`
- **Python Programming**: `#2563EB` (`--track-python`), soft tint `#DBEAFE` / `#1E3A8A`

### Typography (Vietnamese Diacritics Verified)

- **Display & UI Font:** `Be Vietnam Pro` (weights 400, 500, 600, 700 — specifically engineered for Vietnamese diacritics + clean Latin)
- **Code & Timer Font:** `JetBrains Mono` (weights 400, 500, 600 — `tabular-nums` for Pomodoro clocks, XP counters, Python snippets)
- **Google Fonts:** `Be Vietnam Pro` + `JetBrains Mono` with `subsets: ["latin", "vietnamese"]` via `next/font/google`.

```css
/* Applied via next/font/google CSS variables */
--font-sans: var(--font-be-vietnam-pro), system-ui, -apple-system, sans-serif;
--font-mono: var(--font-jetbrains-mono), ui-monospace, monospace;
```

### Spacing & Radius

| Token | Value | Usage |
|---|---|---|
| `--space-xs` | `4px` (`0.25rem`) | Tight inline gaps |
| `--space-sm` | `8px` (`0.5rem`) | Icon gaps, chip spacing |
| `--space-md` | `16px` (`1rem`) | Card padding (mobile), form fields |
| `--space-lg` | `24px` (`1.5rem`) | Card padding (desktop), section gaps |
| `--space-xl` | `32px` (`2rem`) | Page gutters |
| `--radius-sm` | `8px` | Inputs, badges |
| `--radius-md` | `12px` | Cards, panels |
| `--radius-lg` | `16px` | Modals, bottom sheets |

### Responsive & Navigation Shell
- **Desktop (`>= 1024px`)**: Fixed left sidebar (`240px`) + fluid main workspace (`max-width: 1120px`), `Ctrl+K` command palette trigger in header.
- **Mobile (`< 768px`)**: Top compact bar (page title + sync status + quick toggles) + fixed **bottom navigation with 5 tabs** (*Hôm nay*, *Roadmap*, *Ôn tập*, *Thực hành*, *Thêm*).
- **Touch targets**: Minimum `44px × 44px` on all interactive buttons, tabs, and checkboxes.

---

## Anti-Patterns (Do NOT Use)

- ❌ **Non-Vietnamese-safe display fonts** (e.g. Comic Neue, display fonts missing `ư/ơ/ă/đ` kerning)
- ❌ **Hardcoded strings** — every visible label must come from `messages/vi.json` and `messages/en.json`
- ❌ **Emojis as UI icons** — use Lucide SVG icons consistently
- ❌ **Layout-shifting hovers** — no `scale` transforms on cards/buttons
- ❌ **Low-contrast text** — enforce WCAG 2.2 AA (`>= 4.5:1` normal text, `>= 3:1` large text & UI borders)
- ❌ **Invisible focus states** — preserve visible 2px focus ring (`--color-ring`) for keyboard navigation
- ❌ **Ignoring `prefers-reduced-motion`** — disable non-essential transitions/animations when requested

---

## Pre-Delivery Checklist

- [ ] Vietnamese diacritics render cleanly across headings, body, and bold weights
- [ ] Both Light and Dark modes pass WCAG 2.2 AA contrast
- [ ] Language toggle (`VI` / `EN`) updates all UI copy cleanly
- [ ] All icons use Lucide SVG (no raw emoji icons)
- [ ] Touch targets `>= 44px` on mobile (`375px`)
- [ ] Responsive verified at `375px` (mobile) and `1280px`+ (desktop)
- [ ] `prefers-reduced-motion` respected
